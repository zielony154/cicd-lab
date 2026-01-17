pipeline {
    agent any

    tools {
        nodejs 'NodeJS'
    }

    environment {
        // Gdzie Jenkins ma wrzucić zbudowane pliki
        STATIC_OUTPUT = '/var/jenkins_home/static-output'
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Pobieranie kodu z repozytorium...'
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                echo 'Instalacja zależności npm...'
                dir('frontend') {
                    sh '''
                        npm ci || npm install
                    '''
                }
            }
        }

        stage('Build Frontend') {
            steps {
                echo 'Budowanie aplikacji React...'
                dir('frontend') {
                    sh '''
                        npx nx build @org/frontend --configuration=production
                    '''
                }
            }
        }

        stage('Deploy Frontend') {
            steps {
                echo 'Kopiowanie zbudowanych plików do static-server...'
                sh '''
                    rm -rf ${STATIC_OUTPUT}/*
                    cp -r frontend/apps/frontend/dist/* ${STATIC_OUTPUT}/
                    echo "Deploy ukonczony: $(date)" > ${STATIC_OUTPUT}/deploy-info.txt
                '''
            }
        }

        stage('Build Backend') {
            steps {
                echo 'Backend jest budowany przez docker-compose (Dockerfile)'
                echo 'W pełnym ustawieniu można tutaj budować obraz Docker i pushować do registry'
            }
        }
    }

    post {
        success {
            echo '✅ Pipeline ukonczony sukcesem!'
            echo 'Frontend dostepny na: http://localhost:8080'
        }
        failure {
            echo '❌ Pipeline zakonczony błędem!'
        }
        always {
            echo 'Sprzątanie...'
            cleanWs()
        }
    }
}
