pipeline {
    agent any

    environment {
        DOTNET_VERSION = '8.0'
        NODE_VERSION = '20'
    }

    stages {
        // ─── Backend ────────────────────────────────────────────────────────────
        stage('Backend: Build') {
            agent {
                docker {
                    image 'mcr.microsoft.com/dotnet/sdk:8.0'
                    args '-u root:root'
                }
            }
            steps {
                sh '''
                    cd backend
                    dotnet restore TaskManager.sln
                    dotnet build TaskManager.sln -c Release --no-restore
                '''
                archiveArtifacts artifacts: 'backend/src/API/bin/Release/**', fingerprint: true
            }
        }

        stage('Backend: Test') {
            agent {
                docker {
                    image 'mcr.microsoft.com/dotnet/sdk:8.0'
                    args '-u root:root'
                }
            }
            steps {
                sh '''
                    cd backend
                    dotnet test TaskManager.sln -c Release --verbosity normal --collect:"XPlat Code Coverage"
                '''
                publishCoverage adapters: [report('**/coverage.cobertura.xml')]
            }
        }

        // ─── Frontend ───────────────────────────────────────────────────────────
        stage('Frontend: Install') {
            agent {
                docker {
                    image 'node:20'
                    args '-u node'
                }
            }
            steps {
                sh '''
                    cd frontend
                    npm ci
                '''
                stash name: 'node_modules', includes: 'frontend/node_modules/**'
            }
        }

        stage('Frontend: Build') {
            agent {
                docker {
                    image 'node:20'
                    args '-u node'
                }
            }
            steps {
                unstash 'node_modules'
                sh '''
                    cd frontend
                    npm run build
                '''
                archiveArtifacts artifacts: 'frontend/dist/**', fingerprint: true
            }
        }

        // ─── Docker ─────────────────────────────────────────────────────────────
        stage('Docker: Build & Push') {
            when {
                not { branch 'feat/*' }
            }
            environment {
                REGISTRY = credentials('docker-registry')
            }
            steps {
                script {
                    def backImg = docker.build("${env.REGISTRY}/backend:${env.GIT_COMMIT}")
                    def frontImg = docker.build("${env.REGISTRY}/frontend:${env.GIT_COMMIT}")
                    backImg.push()
                    frontImg.push()
                }
            }
        }
    }

    post {
        always {
            cleanWs()
        }
        failure {
            echo 'Pipeline failed — check logs above.'
        }
    }
}
