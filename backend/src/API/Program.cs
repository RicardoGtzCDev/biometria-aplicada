using System.Text;
using System.Text.Json.Serialization;
using DotNetEnv;
using API.Middleware;
using Application.Interfaces;
using Application.Services;
using Infrastructure.Data;
using Infrastructure.Repositories;
using Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

// Load .env from repo root for local development.
// Docker overrides via environment variables in docker-compose.yml.
var envPath = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "..", ".env"));
if (File.Exists(envPath))
{
    Env.Load(envPath);
}

try
{
    var builder = WebApplication.CreateBuilder(args);

    // ─── Database ────────────────────────────────────────────────────────────────
    // DotNetEnv loads AFTER config is built, so ${VAR} placeholders in
    // appsettings.json are not resolved automatically. Patch here.
    var connStr = builder.Configuration.GetConnectionString("DefaultConnection") ?? "";
    if (connStr.Contains("${"))
    {
        connStr = System.Text.RegularExpressions.Regex.Replace(
            connStr,
            @"\$\{([^}]+)\}",
            m => Environment.GetEnvironmentVariable(m.Groups[1].Value) ?? m.Value);
        builder.Configuration["ConnectionStrings:DefaultConnection"] = connStr;
    }

    // ─── JWT config ──────────────────────────────────────────────────────────────
    // Patch Jwt values from env vars (DotNetEnv sets them, but ASP.NET config
    // needs to read from env, not from the static appsettings.json default).
    var envJwtSecret = Environment.GetEnvironmentVariable("JWT_SECRET");
    if (!string.IsNullOrEmpty(envJwtSecret))
    {
        builder.Configuration["Jwt:Secret"] = envJwtSecret;
    }
    var envJwtIssuer = Environment.GetEnvironmentVariable("JWT_ISSUER");
    if (!string.IsNullOrEmpty(envJwtIssuer))
    {
        builder.Configuration["Jwt:Issuer"] = envJwtIssuer;
    }
    var envJwtAudience = Environment.GetEnvironmentVariable("JWT_AUDIENCE");
    if (!string.IsNullOrEmpty(envJwtAudience))
    {
        builder.Configuration["Jwt:Audience"] = envJwtAudience;
    }

    builder.Services.AddDbContext<TaskManagerDbContext>(options =>
        options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

    // ─── DI — Infrastructure ───────────────────────────────────────────────────
    builder.Services.AddScoped<IUserRepository, UserRepository>();
    builder.Services.AddScoped<ITaskRepository, TaskRepository>();

    // ─── DI — Services ─────────────────────────────────────────────────────────
    builder.Services.AddScoped<IPasswordHasher, PasswordHasher>();
    builder.Services.AddSingleton<IJwtService>(sp =>
    {
        var secret = builder.Configuration["Jwt:Secret"] ?? throw new InvalidOperationException("Jwt:Secret is not set.");
        var issuer = builder.Configuration["Jwt:Issuer"] ?? throw new InvalidOperationException("Jwt:Issuer is not set.");
        var audience = builder.Configuration["Jwt:Audience"] ?? throw new InvalidOperationException("Jwt:Audience is not set.");
        return new JwtService(secret, issuer, audience);
    });
    builder.Services.AddScoped<AuthService>();
    builder.Services.AddScoped<TaskService>();

    // ─── Authentication ────────────────────────────────────────────────────────
    var jwtSecret = builder.Configuration["Jwt:Secret"] ?? throw new InvalidOperationException("Jwt:Secret is not set.");
    var jwtIssuer = builder.Configuration["Jwt:Issuer"]!;
    var jwtAudience = builder.Configuration["Jwt:Audience"]!;

    builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ClockSkew = TimeSpan.Zero,
        };
    });

    builder.Services.AddAuthorization();

    // ─── Controllers + JSON ─────────────────────────────────────────────────────
    builder.Services.AddControllers()
        .AddJsonOptions(options =>
        {
            options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
            options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        });

    // ─── Swagger / OpenAPI ──────────────────────────────────────────────────────
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(options =>
    {
        options.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "Task Manager API",
            Version = "v1",
            Description = "Full-stack Task Manager — Biometría Aplicada interview exercise.",
        });

        // JWT bearer auth in Swagger UI
        options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
        {
            Name = "Authorization",
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            In = ParameterLocation.Header,
            Description = "Enter your JWT token.",
        });

        options.AddSecurityRequirement(new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer",
                    },
                },
                Array.Empty<string>()
            },
        });
    });

    // ─── CORS ───────────────────────────────────────────────────────────────────
    builder.Services.AddCors(options =>
    {
        options.AddPolicy("AllowFrontend", policy =>
        {
            var allowedOrigin = builder.Configuration["AllowedOrigins"] ?? "http://localhost:4200";
            policy.WithOrigins(allowedOrigin)
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials();
        });
    });

    var app = builder.Build();

    // ─── Middleware pipeline ────────────────────────────────────────────────────
    app.UseMiddleware<ExceptionHandlingMiddleware>();

    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI(options =>
        {
            options.SwaggerEndpoint("/swagger/v1/swagger.json", "Task Manager API v1");
            options.RoutePrefix = "swagger";
        });
    }

    app.UseCors("AllowFrontend");
    app.UseAuthentication();
    app.UseAuthorization();
    app.MapControllers();

    // ─── Auto-migrate + seed on startup (dev/Docker only) ─────────────────────
    if (app.Environment.IsDevelopment())
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<TaskManagerDbContext>();
        await db.Database.MigrateAsync();
        await DatabaseSeeder.SeedAsync(db);
    }

    app.Run();
}
catch (Exception ex)
{
    Console.WriteLine($"[FATAL] {ex.GetType().Name}: {ex.Message}");
    Console.WriteLine(ex.StackTrace);
}

// Make Program accessible for integration tests
public partial class Program { }
