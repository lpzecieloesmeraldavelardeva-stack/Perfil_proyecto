#!/bin/bash
cd ~/apoyo-deportivo
echo "Esperando a Docker..."
until docker info >/dev/null 2>&1; do sleep 3; done
docker compose up -d
echo "Esperando al sistema..."
until curl -s -o /dev/null localhost:5173; do sleep 2; done
cmd.exe /c start http://localhost:5173
echo "Listo. Puedes cerrar esta ventana."
