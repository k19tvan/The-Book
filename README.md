# The Book — Minimalist Digital Reader

Ứng dụng đọc sách kỹ thuật số tối giản lấy cảm hứng từ Kindle, tập trung tối đa vào **trải nghiệm đọc thuần khiết, đọc song ngữ mượt mà và thao tác nhanh hoàn toàn bằng bàn phím**.

---

## Ảnh chụp màn hình

### Trang chủ Royal Frost (Sáng) — Bố cục ngang & tuyết rơi phía sau thẻ sách
![The Book — Trang chủ Royal Frost Sáng](docs/screenshots/home-royal-frost-light.png)

### Trang chủ Royal Frost (Tối) — Giao diện cung điện mùa đông xanh navy
![The Book — Trang chủ Royal Frost Tối](docs/screenshots/home-royal-frost-dark.png)

### Trình đọc Song ngữ & Đậm đầu từ (Bionic Reading)
![The Book — Đọc song ngữ và Bionic Reading](docs/screenshots/reader-bilingual-bionic.png)

### Chọn đoạn bằng bàn phím (`Shift + ↑↓←→`) & dịch tức thì (`Enter`)
![The Book — Chọn đoạn và dịch tức thì](docs/screenshots/reader-translate-popup.png)

### Lưu cụm từ đã dịch hai bên (`Ctrl + Shift + ←/→`) & Hoàn tác (`Ctrl + Z`)
![The Book — Lưu cụm từ đã dịch hai bên](docs/screenshots/reader-saved-phrases.png)

---

## Tính năng nổi bật

### 1. Thư viện màn hình ngang & Giao diện Băng giá quý tộc (Royal Frost)
- **Bố cục 2 cột tối ưu màn hình ngang**: cột trái cố định hiển thị cuốn **Đang đọc dở** (nút *Đọc tiếp* / *Đọc song ngữ*) cùng vùng kéo-thả nhanh `.epub`; cột phải hiển thị kệ sách dạng **Lưới** hoặc **Danh sách**, kèm tìm kiếm nhanh theo tên sách / tác giả.
- **Chế độ Băng giá (`Royal Frost`)**: nền xanh băng sapphire – bạch kim – nhũ vàng champagne kết hợp hiệu ứng bông tuyết 60fps rơi ở lớp nền phía sau các thẻ sách, tự động dừng khi chuyển tab. Hỗ trợ 3 tông **Sáng / Ấm / Tối** và bật/tắt tức thì ngay trên thanh tiêu đề.
- **Lưu trữ Offline bằng IndexedDB**: nhập file `.epub` trực tiếp trên trình duyệt, không cần tài khoản hay backend; giữ nguyên sách, tiến độ và trang đang đọc kể cả khi tải lại (`F5`).

### 2. Trình đọc EPUB tối giản & nhận diện cấu trúc thông minh
- **Phân tích ngữ nghĩa EPUB tự động**: trích xuất mục lục (NCX/NAV), tự động gộp tiêu đề nhiều dòng và phân cấp rõ ràng `h1 / h2 / h3`, trích dẫn (`blockquote`), danh sách, dấu phân đoạn (`divider`) cùng danh sách mục nhỏ trong ngăn **Mục lục**.
- **2 chế độ đọc linh hoạt**:
  - **Từng trang (Paginated)**: phân trang thông minh tránh bỏ lẻ tiêu đề cuối trang.
  - **Cuộn liên tục (Lazy Scroll)**: tải dần theo từng lô đoạn văn bản để đọc mượt mà ngay cả với chương rất dài.
- **Tuỳ chỉnh hiển thị sâu**: 5 bảng màu đọc (*Sáng*, *Giấy*, *Sepia*, *Chạng vạng*, *Tối*), 4 kiểu chữ (*Literata*, *Newsreader*, *Crimson*, *Inter*), cỡ chữ, khoảng cách dòng, độ rộng lề và chế độ **Toàn màn hình**.

### 3. Đọc Song ngữ, Bionic Reading & Dịch nhanh bằng bàn phím
- **Song ngữ (2 cột / Xen kẽ)**: dịch hàng loạt theo trang/đoạn qua Google Translate, tự động đồng bộ tô sáng câu đang đọc ở cả bản gốc và bản dịch, hỗ trợ chỉnh tỉ lệ chia cột (`45/55`, `50/50`, `55/45`).
- **Đậm đầu từ (Bionic Reading)**: in đậm phần đầu mỗi từ ở cả bản gốc lẫn bản dịch để mắt bám dòng nhanh hơn.
- **Con trỏ đọc gạch chân**: di chuyển mượt từng từ/dòng bằng 4 phím mũi tên, giữ `Shift` để bôi chọn cụm từ/đoạn văn bản rồi nhấn `Enter` (hoặc `D`) để mở thẻ dịch nổi ngay tại vị trí đọc.
- **Lưu trữ cụm từ dịch theo từng trang**: sau khi chọn cụm từ bằng `Shift + mũi tên` (hoặc ngay tại từ đang trỏ / thẻ dịch), nhấn `Ctrl + Shift + ←` hoặc `Ctrl + Shift + →` để quăng kèm bản dịch sang lề trái/phải của **riêng trang đang đọc** (lưu bền vững trong IndexedDB, tự giữ đúng trang ngay cả khi thay đổi cỡ chữ), nhấn `Ctrl + Z` để hoàn tác lưu/xoá/chuyển bên của trang hiện tại, và bật/tắt hiển thị bằng nút **Cụm từ** trên thanh tiêu đề (phím `V`).

---

## Phím tắt trong trình đọc

| Phím tắt | Chức năng |
|---|---|
| `←` `→` `↑` `↓` | Di chuyển con trỏ đọc gạch chân theo từ / dòng |
| `Shift + ← → ↑ ↓` | Mở rộng vùng chọn văn bản bằng bàn phím |
| `Enter` hoặc `D` | Dịch tức thì từ đang trỏ hoặc đoạn đang chọn |
| `Ctrl + Shift + ← / →` | Quăng cụm từ kèm bản dịch sang dải bên trái / phải |
| `Ctrl + Z` | Hoàn tác lưu, xoá hoặc chuyển bên cụm từ |
| `V` | Bật / tắt hiển thị các cụm từ đã lưu hai bên |
| `Ctrl + ←` / `Ctrl + →` | Chuyển trang trước / trang sau |
| `B` | Bật / tắt chế độ **Song ngữ** |
| `G` | Bật / tắt chế độ **Đậm đầu từ (Bionic Reading)** |
| `F` | Bật / tắt chế độ **Toàn màn hình** |
| `Esc` | Đóng thẻ dịch, huỷ vùng chọn hoặc đóng ngăn phụ |

---

## Công nghệ sử dụng

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5
- **Styling**: Tailwind CSS 4, Lucide Icons
- **EPUB & Storage**: `jszip` (phân tích EPUB ngữ nghĩa trực tiếp trên client), `idb` (IndexedDB offline-first)
- **Translation**: API route `/api/translate` tích hợp Google Translate (có bộ nhớ đệm theo phiên)

---

## Cấu trúc thư mục chính

```text
src/
├── app/
│   ├── api/translate/route.ts   # Proxy dịch câu/đoạn sang Google Translate
│   ├── globals.css              # Hệ thống màu đọc & giao diện Royal Frost
│   ├── layout.tsx               # Font serif/sans & metadata "The Book"
│   └── page.tsx
├── components/
│   ├── AppShell.tsx             # Header, chuyển Sáng/Ấm/Tối & lớp nền Băng giá
│   ├── SnowfallOverlay.tsx      # Canvas tuyết rơi 60fps nằm sau UI (z-0)
│   ├── BookCover.tsx            # Hiển thị bìa EPUB & bìa thiết kế tối giản
│   ├── screens/
│   │   └── LibraryScreen.tsx    # Màn hình thư viện 2 cột cho màn hình ngang
│   └── reader/
│       └── ReaderScreen.tsx     # Trình đọc tối giản, song ngữ, Bionic & phím tắt
├── context/FolioContext.tsx     # Quản lý trạng thái sách, cài đặt & tự nâng cấp EPUB
├── data/sampleBooks.ts          # 4 cuốn sách mẫu đi kèm sẵn
└── lib/
    ├── db.ts                    # Lưu trữ IndexedDB (sách, file EPUB, bookmark, settings)
    ├── importers.ts             # Trình phân tích EPUB ngữ nghĩa & mục lục
    └── translate.ts             # Batch dịch câu và dịch từ/đoạn
```

---

## Cài đặt & Chạy dự án

Yêu cầu: **Node.js 20+**

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy môi trường phát triển
npm run dev
```

Mở trình duyệt tại [http://localhost:3000](http://localhost:3000).

### Build & chạy bản Production

```bash
npm run build
npm run start
```

### Kiểm tra mã nguồn

```bash
npm run lint
npx tsc --noEmit
```


## Đăng nhập & đồng bộ máy chủ (tuỳ chọn)

Đặt `NEXT_PUBLIC_API_URL` (xem `.env.example`) để bật màn hình đăng nhập và đồng bộ
thư viện, ghi chú, từ đã lưu, cài đặt và file sách lên máy chủ riêng. Nếu để trống, app
chạy hoàn toàn cục bộ như trước (IndexedDB). IndexedDB vẫn là bộ nhớ đệm offline.

```
Trình duyệt ──> Vercel (giao diện + /api/translate)
Trình duyệt ──HTTPS──> ngrok ──> API (cổng 5208) ──> Postgres (cổng 5308, chỉ nội bộ)
```

- `server/` là API Node (Express + pg), chạy trong container `enn-dev`:
  `server/start.sh` (đọc `DATABASE_URL`, `PORT`, `ALLOWED_ORIGINS`, `ALLOW_REGISTER` từ `.env`).
- `server/backup.sh` dump Postgres vào thư mục `backups/`.
- Tunnel: `ngrok http http://<host>:5208`. Khi URL ngrok đổi, cập nhật `NEXT_PUBLIC_API_URL` trên Vercel và deploy lại.
- Sau khi biết domain Vercel, đặt `ALLOWED_ORIGINS=https://<domain>` trong `.env` của server.
