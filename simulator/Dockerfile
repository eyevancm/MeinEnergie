FROM python:3.12-slim

WORKDIR /simulator

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# chaos_state.json lives in the shared chaos_state Docker volume at /state
ENV STATE_FILE=/state/chaos_state.json
