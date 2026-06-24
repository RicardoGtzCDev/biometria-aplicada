using Xunit;
using Application.Common;
using FluentAssertions;

namespace Application.UnitTests.DTOs;

public class PagedResultTests
{
    [Theory]
    [InlineData(25, 10, 3)]   // 25 items, 10 per page → 3 pages
    [InlineData(10, 10, 1)]  // 10 items, 10 per page → 1 page
    [InlineData(1, 10, 1)]    // 1 item, 10 per page → 1 page
    [InlineData(0, 10, 0)]    // 0 items → 0 pages
    [InlineData(11, 10, 2)]   // 11 items, 10 per page → 2 pages
    [InlineData(20, 5, 4)]    // 20 items, 5 per page → 4 pages
    public void TotalPages_CalculatesCorrectly(int totalCount, int pageSize, int expectedPages)
    {
        var result = new PagedResult<string>
        {
            Items = Array.Empty<string>(),
            TotalCount = totalCount,
            Page = 1,
            PageSize = pageSize,
        };

        result.TotalPages.Should().Be(expectedPages);
    }

    [Fact]
    public void TotalPages_ReturnsZero_WhenPageSizeIsZero()
    {
        var result = new PagedResult<string>
        {
            Items = Array.Empty<string>(),
            TotalCount = 10,
            Page = 1,
            PageSize = 0,
        };

        result.TotalPages.Should().Be(0);
    }
}
