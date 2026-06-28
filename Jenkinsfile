// Plantilla Jenkinsfile thin — Portal CAE Frontend. Patrón verificado con DevOps Ontime: build delegado al job central arq-aks. NO añadir stages adicionales — todo el build/push/deploy lo orquesta arq-aks.
pipeline {
    agent any
    parameters {
        string(name: 'BRANCH', defaultValue: '', description: 'Rama Git a desplegar')
        booleanParam(name: 'DELETE', defaultValue: false, description: 'Eliminar despliegue')
    }
    environment {
        ENTORNO     = "arq-aks"
        ARQUETIPO   = "arq-node"
        REPOSITORIO = "webapp-cae-frontend"
        GRUPO       = "CAE"
        PROYECTO    = "webapp-cae-frontend"
        SUBDOMAIN   = "aks"
    }
    stages {
        stage("Ejecutar job") {
            steps {
                script {
                    build job: env.ENTORNO,
                        parameters: [
                            string(name: 'ARQUETIPO',    value: env.ARQUETIPO),
                            string(name: 'REPOSITORIO', value: env.REPOSITORIO),
                            string(name: 'GRUPO',        value: env.GRUPO),
                            string(name: 'PROYECTO',     value: env.PROYECTO),
                            string(name: 'BRANCH',       value: params.BRANCH),
                            string(name: 'SUBDOMAIN',    value: env.SUBDOMAIN),
                            booleanParam(name: 'DELETE', value: params.DELETE)
                        ],
                        wait: true
                }
            }
        }
    }
    post { always { cleanWs() } }
}
