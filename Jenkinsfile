pipeline {
    agent any

    environment {
        DOTNET_VERSION = '8.0'
        NODE_VERSION = '20'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Backend: Build') {
            steps {
                sh '''
                    cd backend
                    dotnet restore TaskManager.sln
                    dotnet build TaskManager.sln -c Release --no-restore
                '''
            }
        }

        stage('Backend: Test') {
            steps {
                sh '''
                    cd backend
                    dotnet test TaskManager.sln -c Release --verbosity normal
                '''
            }
        }

        stage('Frontend: Install') {
            steps {
                sh '''
                    cd frontend
                    npm ci
                '''
            }
        }

        stage('Frontend: Build') {
            steps {
                sh '''
                    cd frontend
                    npm run build
                '''
            }
        }
    }

    post {
        failure {
            echo 'Pipeline failed — check logs above.'
        }
        always {
            deleteDir()
        }
    }
}
