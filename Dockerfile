FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Set environment variable to ensure python output is sent straight to terminal
ENV PYTHONUNBUFFERED=1

EXPOSE 5005

CMD ["python", "app.py"]
