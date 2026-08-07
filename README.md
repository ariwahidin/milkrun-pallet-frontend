# MilkRun Pallet Tracker

Sistem tracking stok pallet milk-run berbasis web yang menggantikan pencatatan manual Excel. Terdiri dari backend Go (Fiber + GORM) dan frontend Next.js.

## 📋 Fitur Utama

- **Autentikasi & Otorisasi**: Login JWT dengan role-based access (Admin & Transporter)
- **Master Data Management**: Kelola Suppliers, Pallet Types, dan Routes
- **Trip Recording**: Catat perjalanan milk-run dengan pergerakan pallet per supplier
- **Daily Stock Ledger**: Laporan stok harian otomatis (pengganti Excel) dengan:
  - Opening Stock = Closing Stock hari sebelumnya
  - Closing Stock = Opening + Empty Masuk - Empty Keluar
  - Balance = Closing - Forecast
  - Status = NG jika Closing < Forecast, OK jika sebaliknya
- **Forecast Management**: Input forecast D-1 untuk setiap supplier + pallet type
- **Filtering & Export**: Filter data dengan berbagai parameter, export ke CSV

## 🛠 Tech Stack

### Backend
- **Go 1.21+** dengan Fiber v2 (web framework)
- **GORM** dengan SQL Server driver
- **JWT** untuk autentikasi
- **Bcrypt** untuk hashing password

### Frontend
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS** untuk styling
- **Zustand** untuk state management
- **React Hook Form** untuk form handling
- **Axios** untuk API calls
- **date-fns** untuk date utilities
- **Lucide React** untuk icons

## 📦 Prerequisites

Pastikan sudah terinstall:

1. **Go 1.21 atau lebih baru**
   - Download: https://go.dev/dl/
   - Verifikasi: `go version`

2. **Node.js 18+ dan npm**
   - Download: https://nodejs.org/
   - Verifikasi: `node -v` dan `npm -v`

3. **SQL Server** (Express/Developer/Standard)
   - Download SQL Server Express: https://www.microsoft.com/sql-server/sql-server-downloads
   - Atau gunakan Docker: `docker run -e "ACCEPT_EULA=Y" -e "SA_PASSWORD=YourStrong@Passw0rd" -p 1433:1433 -d mcr.microsoft.com/mssql/server:2022-latest`

4. **SQL Server Management Studio (SSMS)** atau Azure Data Studio (opsional, untuk manajemen database)

## 🚀 Instalasi & Setup

### 1. Setup Database

1. Buka SQL Server Management Studio (SSMS)
2. Connect ke SQL Server instance Anda
3. Buat database baru:
   ```sql
   CREATE DATABASE milkrun_pallet;
   GO
   ```
4. Buat user untuk aplikasi (opsional, atau gunakan sa):
   ```sql
   CREATE LOGIN golang WITH PASSWORD = 'StrongPassword123!';
   GO
   USE milkrun_pallet;
   GO
   CREATE USER golang FOR LOGIN golang;
   GO
   ALTER ROLE db_owner ADD MEMBER golang;
   GO
   ```

### 2. Setup Backend (Go)

1. Masuk ke folder backend:
   ```bash
   cd milkrun-backend
   ```

2. Copy file `.env.example` menjadi `.env`:
   ```bash
   # Windows PowerShell
   Copy-Item .env.example .env

   # Atau Linux/Mac
   cp .env.example .env
   ```

3. Edit file `.env` sesuai konfigurasi database Anda:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=1433
   DB_USER=golang
   DB_PASSWORD=StrongPassword123!
   DB_NAME=milkrun_pallet

   # JWT Configuration
   JWT_ACCESS_SECRET=your-super-secret-key-change-this-in-production
   JWT_ACCESS_EXPIRY=60m
   JWT_REFRESH_EXPIRY=168h

   # CORS Configuration
   ALLOWED_ORIGINS=http://localhost:5173

   # Rate Limiting
   LOGIN_RATE_LIMIT=5
   LOGIN_RATE_WINDOW=1m

   # Application
   APP_PORT=3000
   APP_ENV=development
   ```

4. Install dependencies:
   ```bash
   go mod download
   ```

5. Jalankan database migration (otomatis saat start pertama kali):
   ```bash
   go run main.go
   ```

6. Backend sekarang berjalan di `http://localhost:3000`

### 3. Seed Initial Admin User

**PENTING**: Sebelum bisa login, Anda perlu membuat user admin pertama.

```bash
# Dari folder milkrun-backend
go run cmd/seed/main.go
```

Ini akan membuat user admin dengan kredensial:
- **Username**: `admin`
- **Password**: `ChangeMe123!`

⚠️ **GANTI PASSWORD INI segera setelah login pertama kali!**

### 4. Setup Frontend (Next.js)

1. Masuk ke folder frontend:
   ```bash
   cd milkrun-frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. (Opsional) Buat file `.env.local` jika backend tidak di `localhost:3000`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3000
   ```

4. Jalankan development server:
   ```bash
   npm run dev
   ```

5. Frontend sekarang berjalan di `http://localhost:5173`

## 🎯 Cara Menjalankan Project

### Development Mode

1. **Start Backend** (Terminal 1):
   ```bash
   cd milkrun-backend
   go run main.go
   ```

2. **Start Frontend** (Terminal 2):
   ```bash
   cd milkrun-frontend
   npm run dev
   ```

3. Buka browser dan akses: `http://localhost:5173`

4. Login dengan kredensial default:
   - Username: `admin`
   - Password: `ChangeMe123!`

### Production Build

**Backend:**
```bash
cd milkrun-backend
go build -o milkrun-backend.exe main.go
./milkrun-backend.exe
```

**Frontend:**
```bash
cd milkrun-frontend
npm run build
npm start
```

## 📱 Struktur Aplikasi

### Backend (milkrun-backend)
```
milkrun-backend/
├── main.go                 # Entry point
├── config/                 # Konfigurasi aplikasi
├── database/               # Database connection
├── models/                 # Data models (User, Supplier, Route, Trip, DailyStock)
├── handlers/               # HTTP handlers (controllers)
├── middleware/             # Auth & security middleware
├── routes/                 # Route definitions
├── services/               # Business logic (stock calculation)
├── utils/                  # Helper functions (JWT, password, response)
└── cmd/seed/               # Database seeder
```

### Frontend (milkrun-frontend)
```
milkrun-frontend/
├── src/
│   ├── app/                # Next.js pages (App Router)
│   │   ├── login/          # Login page
│   │   └── dashboard/      # Dashboard & CRUD pages
│   ├── components/         # Reusable UI components
│   ├── lib/                # Utilities & types
│   │   ├── types.ts        # TypeScript interfaces
│   │   ├── api.ts          # Axios client with auth
│   │   └── utils.ts        # Helper functions
│   └── stores/             # Zustand stores (auth)
├── public/                 # Static assets
└── package.json
```

## 🔐 User Roles

### Admin
- **Akses penuh** ke semua fitur
- Dapat mengelola master data (Suppliers, Pallet Types, Routes)
- Dapat membuat user baru
- Dapat input forecast
- Dapat catat trip

### Transporter
- **Baca** master data
- **Catat trip** (perjalanan milk-run)
- **Lihat** daily stock report
- **Tidak bisa** edit master data atau forecast

## 📊 Flow Bisnis Utama

1. **Setup Master Data** (Admin):
   - Buat Suppliers (contoh: PT ABC, PT XYZ)
   - Buat Pallet Types (contoh: 1200, 1000)
   - Buat Routes dengan urutan kunjungan supplier

2. **Catat Trip** (Admin/Transporter):
   - Pilih Route
   - Pilih Tanggal & Cycle Number
   - Input pergerakan pallet per stop:
     - Empty Masuk (pallet_dropped_qty)
     - Empty Keluar (pallet_picked_up_qty)
   - Simpan → **Daily Stock otomatis dihitung**

3. **Input Forecast** (Admin):
   - Masuk ke Daily Stock
   - Klik Edit pada row yang ingin diupdate
   - Input forecast quantity
   - Simpan → Balance & Status otomatis diupdate

4. **Monitoring Daily Stock**:
   - Filter berdasarkan Supplier, Pallet Type, Tanggal, Status
   - Lihat status NG (alert) jika Closing < Forecast
   - Export ke CSV untuk reporting

## 🐛 Troubleshooting

### Backend tidak bisa connect ke SQL Server

**Solusi**:
1. Pastikan SQL Server service running
2. Periksa firewall: port 1433 harus terbuka
3. Jika menggunakan named instance, gunakan format: `server\\instance,1433`
4. Cek kredensial di file `.env`

### Frontend error CORS

**Solusi**:
- Pastikan `ALLOWED_ORIGINS` di backend `.env` sudah sesuai dengan URL frontend
- Default: `http://localhost:5173`

### Login error "invalid username or password"

**Solusi**:
1. Pastikan sudah menjalankan seeder: `go run cmd/seed/main.go`
2. Periksa database apakah user admin sudah ada
3. Username & password case-sensitive

### Daily Stock tidak terupdate setelah trip

**Solusi**:
- Periksa log backend untuk error
- Pastikan supplier_id dan pallet_type_id di trip stop valid
- Recalculation dilakukan otomatis saat trip dibuat

### npm install gagal

**Solusi**:
1. Hapus folder `node_modules` dan file `package-lock.json`
2. Jalankan ulang `npm install`
3. Atau gunakan `npm install --legacy-peer-deps`

## 📝 API Endpoints

Backend menyediakan RESTful API di `http://localhost:3000/api/v1`:

### Public
- `POST /auth/login` - Login
- `POST /auth/refresh` - Refresh token
- `POST /auth/logout` - Logout

### Protected (requires Bearer token)
- `GET /suppliers` - List suppliers
- `GET /pallet-types` - List pallet types
- `GET /routes` - List routes with stops
- `GET /trips` - List trips (filterable)
- `GET /daily-stocks` - List daily stock (filterable)
- `PUT /daily-stocks/forecast` - Update forecast (admin only)

Untuk dokumentasi lengkap, lihat `milkrun-backend/README.md`

## 🔄 Updates & Maintenance

### Update Dependencies

**Backend:**
```bash
cd milkrun-backend
go get -u ./...
go mod tidy
```

**Frontend:**
```bash
cd milkrun-frontend
npm update
```

### Backup Database

```sql
BACKUP DATABASE milkrun_pallet 
TO DISK = 'C:\\Backups\\milkrun_pallet.bak'
WITH FORMAT;
```

## 📧 Support

Jika ada pertanyaan atau issue, silakan buat issue di repository ini.

## 📄 License

Copyright © 2026. All rights reserved.
