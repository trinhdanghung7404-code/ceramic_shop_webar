# Ceramic Shop WebAR Server

Dịch vụ hiển thị 3D & WebAR (`@google/model-viewer`) cho **Hữu Nhật — Gốm Sứ Nghệ Thuật**, đóng gói sẵn cho Docker trên Ubuntu Server.

## 1. Triển khai bằng Docker trên Ubuntu Server

1. Copy/clone thư mục `WebAR` lên máy Ubuntu (không chép `.env` cũ hay `cloudflared.exe`).
2. Tạo file `.env` từ mẫu:
   ```bash
   cp .env.example .env
   ```
3. Điền 2 biến bắt buộc trong `.env`:
   - `BACKEND_URL`: Địa chỉ API của Backend chính (`https://api.gomsuhuunhat.io.vn` hoặc `http://<IP_LAN_MAY_BE>:5000`).
   - `TUNNEL_TOKEN`: Token mới sau khi bấm **Rotate token** trong Cloudflare Zero Trust (`webar-gomsuhuunhat`).
4. Khởi chạy:
   ```bash
   docker compose up -d --build
   ```
   *(Vì `cloudflared` dùng `network_mode: "service:webar"`, cấu hình route `http://127.0.0.1:8080` trên Cloudflare Dashboard giữ nguyên không cần sửa).*

## 2. Kiểm tra nhanh
- Health check nội bộ: `curl http://127.0.0.1:8080/health`
- Truy cập công khai: `https://webar.gomsuhuunhat.io.vn`
- Proxy API chỉ mở duy nhất `GET /api/v1/products/:id`, các route `/api/*` khác trả `403`.
