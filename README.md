# Rezervacija sejnih sob

Spletna full-stack aplikacija za upravljanje in rezervacijo sejnih sob v podjetju.  
Aplikacija omogoča prijavo uporabnikov, upravljanje sejnih sob (ADMIN) ter ustvarjanje in upravljanje rezervacij (USER / ADMIN).

---

## 🧩 Tehnologije

### Backend
- **NestJS**
- **Prisma ORM**
- **PostgreSQL**
- **JWT (avtentikacija)**
- **Role-based avtorizacija (ADMIN / USER)**

### Frontend
- **React (Vite)**
- **TypeScript**
- **Axios**
- **CSS**

---

## 👤 Uporabniške vloge

### USER
- prijava / odjava / registracija
- ustvarjanje rezervacij (tudi ponavljajočih se tedenskih)
- urejanje in brisanje **samo svojih** rezervacij (in serij)
- nalaganje avatarja

### ADMIN
- vse pravice USER-ja
- ustvarjanje, urejanje in brisanje sejnih sob
- urejanje in brisanje **vseh** rezervacij (in serij)

---

## 🔐 Varnost

- JWT avtentikacija (`JWT_SECRET` je obvezen)
- Role-based avtorizacija (globalna `JwtAuthGuard` in `RolesGuard`)
- Backend validacija (DTO + `class-validator` + `ValidationPipe`)
- Zaščiteni endpointi in `ParseIntPipe` za ID parametre
- Preprečevanje dvojnih rezervacij v istem terminu (znotraj serializirane transakcije)

---

## 📦 Funkcionalnosti

- Registracija in prijava uporabnikov
- CRUD za sejne sobe (ADMIN)
- CRUD za rezervacije
- Preverjanje konflikta rezervacij
- Ponavljajoče rezervacije (tedensko, do 52 tednov) in brisanje serije
- Nalaganje avatarja uporabnika (z brisanjem stare slike)
- Prikaz podatkov in napak v frontendu

---

## 🗂️ Podatkovni model

- **User**
- **Room**
- **Reservation**

Relacije:
- User 1:N Reservation
- Room 1:N Reservation

---

## ▶️ Zagon projekta

### 1. Okoljske spremenljivke

Kopiraj primer konfiguracije za backend in frontend:

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

Nastavi `DATABASE_URL` in varen `JWT_SECRET` v `.env`.

### 2. Backend

```bash
npm install
npx prisma migrate dev
npm run start:dev
```

Backend teče na `http://localhost:3000`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend teče na `http://localhost:5173`.

---

## 🧪 Testi in build

### Backend
```bash
npm test
npm run build
```

### Frontend
```bash
cd frontend
npm run build
npm run lint
```
