from locust import HttpUser, task, between

class MiUsuario(HttpUser):
    wait_time = between(1, 3)  # Espera aleatoria entre 1 y 3 segundos

    @task
    def verificar_status(self):
        self.client.get("/api/dummy")

    # @task(2)  # Mayor frecuencia relativa de esta tarea
    # def obtener_usuarios(self):
    #     self.client.get("/usuarios")
