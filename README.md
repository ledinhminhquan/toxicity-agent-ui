# Toxicity Agent UI for Vercel

Giao diện Next.js này tương thích trực tiếp với backend FastAPI hiện tại của repo `toxicity_agent_project_final`.

## API contract đã dùng

Frontend này gọi đúng 2 endpoint hiện tại của repo:

- `GET /health`
- `POST /v1/moderate`

Request hỗ trợ:

- `{ "text": "..." }`
- `{ "texts": ["...", "..."] }`

Response mong đợi:

```json
{
  "results": [
    {
      "action": "ALLOW",
      "overall_score": 0.12,
      "label_scores": {"toxic": 0.1},
      "model_used": "detoxify:unbiased-small",
      "language": "en",
      "policy_message": "...",
      "explanation": "...",
      "request_human_review": false
    }
  ]
}
```

## Local dev

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Vercel deploy

1. Push thư mục này lên GitHub.
2. Đăng nhập Vercel bằng GitHub.
3. Bấm **New Project**.
4. Chọn repo frontend này.
5. Thêm environment variable:

```bash
NEXT_PUBLIC_API_BASE_URL=https://your-backend-url.example.com
```

6. Deploy.

## Gợi ý

- Backend nên chạy bằng `configs/infer_final.yaml`, không phải `configs/infer.yaml`.
- Nếu backend ở Hugging Face Docker Space, nhớ test `/health` trước khi nối frontend.
