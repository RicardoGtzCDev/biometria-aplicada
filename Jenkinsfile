pipeline {
    agent any

    environment {
        DOTNET_VERSION = '8.0'
        NODE_VERSION = '20'
        REPO_DIR = 'biometria-api'
    }

    stages {
        stage('Checkout') {
            steps {
                sh '''
                    rm -rf ${REPO_DIR}
                    git clone /repo.git ${REPO_DIR}
                '''
            }
        }

        stage('Backend: Build') {
            steps {
                sh '''
                    cd ${REPO_DIR}/backend
                    dotnet restore TaskManager.sln
                    dotnet build TaskManager.sln -c Release --no-restore
                '''
            }
        }

        stage('Backend: Test') {
            steps {
                sh '''
                    cd ${REPO_DIR}/backend
                    dotnet test TaskManager.sln -c Release --verbosity normal
                '''
            }
        }

        stage('Frontend: Install') {
            steps {
                sh '''
                    cd ${REPO_DIR}/frontend
                    npm ci
                '''
            }
        }

        stage('Frontend: Build') {
            steps {
                sh '''
                    cd ${REPO_DIR}/frontend
                    npm run build
                '''
            }
        }

        stage('Deploy: Docker Build') {
            steps {
                sh '''
                    cd ${REPO_DIR}
                    docker compose build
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
