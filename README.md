# 📚 BookStore — Full-Stack MERN Application

A complete, production-ready online bookstore built with the MERN stack (MongoDB, Express, React, Node.js). Features a modern UI, JWT authentication, shopping cart, order management, and an admin dashboard with real-time analytics.

---

## 🌟 Features

### Customer Features
- 🔐 **Authentication** — Register, login, JWT-based sessions
- 📖 **Browse Books** — Search, filter by category/genre/price/rating, sort, paginate
- 📄 **Book Detail** — Cover image, condition, description, reviews, ratings, stock status
- 🛒 **Shopping Cart** — Add/remove/update items, real-time totals
- 💳 **Checkout** — Shipping address, simulated payment (COD, Card, UPI, Net Banking)
- 📦 **Orders** — Order history, order detail, cancellation, delivery tracking timeline
- ⭐ **Reviews** — Submit ratings and reviews on books
- 👤 **Profile** — Update personal info, address, change password

### Admin Features
- 📊 **Dashboard** — Live stats (revenue, users, orders, books), sales charts
- 📚 **Book Intake** — Review seller listings, approve/reject, manage collection through receipt
- 👥 **Manage Users** — View, change roles, activate/deactivate accounts
- 🚚 **Delivery Personnel** — Create and manage personnel profiles; monitor availability and current assignments
- 🛍️ **Manage Orders** — Confirm orders, prepare deliveries, and assign available delivery personnel
- 🏷️ **Manage Categories** — Create, update, delete categories

### Seller Features
- 🏪 **Seller Workspace** — Separate role-protected dashboard and navigation
- 📚 **Inventory** — Publish and manage books with condition, ISBN, details, and cover image
- 📈 **Sales Overview** — Seller-scoped revenue, order counts and low-stock alerts
- 📦 **Orders** — View sales containing the seller's books and their delivery progress

### Delivery Boy Features
- 🚚 **Delivery Dashboard** — View assigned customer orders and update pickup, out-for-delivery, delivered, or failed progress

### Roles
- **Customer** — Browse, purchase, review books and manage personal orders/profile
- **Seller** — Manage owned listings and view sales containing those books
- **Delivery Boy** — View assigned deliveries and update customer delivery progress
- **Admin** — Manage the store catalog, users, categories, orders and analytics

Seller-submitted books are published to the storefront immediately and can be hidden or removed by the seller or an administrator. Collection status is tracked on the book; customer delivery status is tracked separately on each order. Administrators can create delivery-personnel accounts from **Admin → Delivery Personnel**; existing accounts can also be promoted from **Admin → Users**. The same personnel pool serves collections and customer deliveries. Assignment choices include only active, available people, and active assignments are enforced in the database so a person cannot be assigned to two tasks at once. Registration allows customers or sellers; administrator and delivery-boy access cannot be self-selected.

Cover images can be uploaded as JPG, PNG, or WebP files up to 5 MB. They are stored in `server/uploads/books`; use durable shared storage for multi-instance production deployments.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, JavaScript |
| Styling | Tailwind CSS v4, Playfair Display + Inter fonts |
| State | React Context API (Auth + Cart) |
| Routing | React Router DOM v7 |
| HTTP | Axios |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Auth | JWT, bcryptjs |
| Validation | express-validator |

---

## 📁 Project Structure

```
BookStore/
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── api/
│   │   │   └── index.js       # Axios API client + all endpoints
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── book/
│   │   │   │   └── BookCard.jsx
│   │   │   └── common/
│   │   │       ├── Footer.jsx
│   │   │       ├── Loader.jsx
│   │   │       ├── Navbar.jsx
│   │   │       └── StarRating.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── CartContext.jsx
│   │   ├── pages/
│   │   │   ├── seller/
│   │   │   │   ├── SellerLayout.jsx
│   │   │   │   ├── Dashboard.jsx
│   │   │   │   ├── ManageBooks.jsx
│   │   │   │   └── Orders.jsx
│   │   │   ├── admin/
│   │   │   │   ├── AdminLayout.jsx    # Sidebar layout
│   │   │   │   ├── Dashboard.jsx      # Stats + charts
│   │   │   │   ├── ManageBooks.jsx    # CRUD books
│   │   │   │   ├── ManageUsers.jsx    # Manage users
│   │   │   │   ├── ManageOrders.jsx   # Update order status
│   │   │   │   ├── ManageDeliveryPersonnel.jsx
│   │   │   │   └── ManageCategories.jsx
│   │   │   ├── BookDetail.jsx
│   │   │   ├── Books.jsx
│   │   │   ├── Cart.jsx
│   │   │   ├── Checkout.jsx
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── NotFound.jsx
│   │   │   ├── OrderConfirmation.jsx
│   │   │   ├── OrderDetail.jsx
│   │   │   ├── Orders.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── Register.jsx
│   │   ├── routes/
│   │   │   └── ProtectedRoute.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
│
└── server/                    # Express backend
    ├── config/
    │   └── db.js              # MongoDB connection
    ├── controllers/
    │   ├── adminController.js
    │   ├── sellerController.js
    │   ├── authController.js
    │   ├── bookController.js
    │   ├── cartController.js
    │   ├── categoryController.js
    │   ├── orderController.js
    │   ├── reviewController.js
    │   └── userController.js
    ├── middleware/
    │   ├── authMiddleware.js
    │   └── errorMiddleware.js
    ├── models/
    │   ├── Book.js
    │   ├── Cart.js
    │   ├── Category.js
    │   ├── DeliveryAssignment.js
    │   ├── Order.js
    │   ├── Review.js
    │   └── User.js
    ├── routes/
    │   ├── adminRoutes.js
    │   ├── sellerRoutes.js
    │   ├── authRoutes.js
    │   ├── bookRoutes.js
    │   ├── cartRoutes.js
    │   ├── categoryRoutes.js
    │   ├── orderRoutes.js
    │   ├── reviewRoutes.js
    │   └── userRoutes.js
    ├── services/
    │   └── deliveryAssignmentService.js
    ├── seed/
    │   └── seed.js            # Database seeder (20+ books)
    ├── server.js
    ├── .env.example
    └── package.json
```

---

## ⚙️ Environment Variables

Copy `server/.env.example` to `server/.env` and set your private MongoDB connection string and a unique, high-entropy `JWT_SECRET`. Never commit `.env` files or real credentials. `client/.env.example` is optional; its default `VITE_API_URL=/api` works with the Vite development proxy.

Keep the client API URL relative in local development so Vite forwards `/api` requests through its configured proxy. This avoids browser CORS restrictions across `localhost` and `127.0.0.1`. For a separate frontend/API deployment, set `VITE_API_URL` to the API URL and add the frontend origin to the server CORS allowlist.

---

## 🚀 Installation & Setup

### Prerequisites
- **Node.js** v18 or higher
- **MongoDB** (local installation or MongoDB Atlas)
- **npm** or **pnpm**

### 1. Clone / Navigate to project

```bash
cd BookStore
```

### 2. Install Server Dependencies

```bash
cd server
npm install
```

### 3. Install Client Dependencies

```bash
cd ../client
npm install
```

### 4. Configure Environment

Copy the example env file and edit it with your own local MongoDB URI and secret:

```bash
cd server
copy .env.example .env
```

For MongoDB Atlas, use the connection string from your own Atlas project. Generate a unique JWT secret instead of using an example value.

The client uses `/api` by default. If needed, copy `client/.env.example` to `client/.env`.

### 5. Seed the Database

```bash
cd server
npm run seed
```

This safely ensures six categories and 20+ sample books exist. It does not delete existing users, categories, books, or order history and does not create accounts with default passwords.

Sellers can create an account from the registration page by selecting **Sell books**. An administrator can also promote an existing user to seller from **Admin → Users**.

On server startup, the six starter book categories are inserted only when missing; existing categories and catalog data are preserved. Admins can add or manage more categories in the admin console.

In PowerShell, enter a private admin name, email, and unique password (at least 12 characters), run the command, and then remove those temporary environment variables:

```powershell
$env:ADMIN_BOOTSTRAP_NAME = Read-Host 'Admin name'
$env:ADMIN_BOOTSTRAP_EMAIL = Read-Host 'Admin email'
$securePassword = Read-Host 'Admin password' -AsSecureString
$env:ADMIN_BOOTSTRAP_PASSWORD = [System.Net.NetworkCredential]::new('', $securePassword).Password
npm run create-admin
Remove-Item Env:ADMIN_BOOTSTRAP_NAME, Env:ADMIN_BOOTSTRAP_EMAIL, Env:ADMIN_BOOTSTRAP_PASSWORD
```

The command refuses to overwrite an existing admin or change the role/password of an existing account.

### 6. Start the Backend

```bash
cd server
npm run dev
```

Server runs at **http://localhost:5000**

### 7. Start the Frontend

```bash
cd client
npm run dev
```

Frontend runs at **http://localhost:5173**

---

Create customer and seller accounts through the registration page. Bootstrap the first administrator using the `create-admin` command above; no default test credentials are included.

---

## 📡 API Endpoints

### Auth
| Method | URL | Description |
|--------|-----|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |

### Books
| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/books` | Get all books (search, filter, paginate) |
| GET | `/api/books/featured` | Get featured books |
| GET | `/api/books/:id` | Get single book |
| POST | `/api/books` | Create book (Admin or Seller; sellers are assigned as owner) |
| POST | `/api/books/images` | Upload a book cover (Admin or Seller; JPG, PNG, or WebP, up to 5 MB) |
| PUT | `/api/books/:id` | Update book (Admin or owning Seller) |
| DELETE | `/api/books/:id` | Soft-delete book (Admin or owning Seller) |

### Cart
| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/cart` | Get user's cart |
| POST | `/api/cart` | Add item to cart |
| PUT | `/api/cart/:itemId` | Update item quantity |
| DELETE | `/api/cart/:itemId` | Remove item |
| DELETE | `/api/cart` | Clear cart |

### Orders
| Method | URL | Description |
|--------|-----|-------------|
| POST | `/api/orders` | Place order |
| PUT | `/api/orders/:id/pay` | Complete the simulated online payment |
| GET | `/api/orders` | Get my orders |
| GET | `/api/orders/:id` | Get order detail |
| PUT | `/api/orders/:id/cancel` | Cancel order |

### Admin
| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/admin/stats` | Dashboard stats + charts |
| GET | `/api/admin/books` | All book listings and collection states |
| PUT | `/api/admin/books/:id/workflow` | Approve/reject listings and advance collection status |
| GET | `/api/admin/users` | All users |
| PUT | `/api/admin/users/:id` | Update user |
| GET | `/api/admin/orders` | All orders |
| PUT | `/api/admin/orders/:id` | Advance delivery status and assign a delivery boy |

### Seller
| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/seller/stats` | Seller inventory and sales summary |
| GET | `/api/seller/books` | Seller's own inventory, including hidden listings |
| GET | `/api/seller/orders` | Orders containing the seller's books, filtered to their items |

### Delivery Boy
| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/delivery/orders` | Assigned deliveries |
| PUT | `/api/delivery/orders/:id/status` | Mark pickup, delivery, or delivery failure |

---

## 🗄️ Database Schema

### Collections
- **Users** — name, email, password (hashed), role, phone, address
- **Books** — title, author, description, genre, condition, price, discountedPrice, coverImage, isbn, stock, approvalStatus, collectionStatus/history, category (ref), seller (ref)
- **Categories** — name, slug, description, image
- **Orders** — user (ref), items[] (including seller and condition snapshots), shippingAddress, paymentMethod, totalPrice, payment state, deliveryStatus/history, deliveryBoy (ref)
- **Reviews** — book (ref), user (ref), rating, title, comment
- **Carts** — user (ref), items[]

---

## 🏃 Available Scripts

### Server
```bash
npm start       # Production start
npm run dev     # Development with nodemon
npm run seed    # Seed database
```

### Client
```bash
npm run dev     # Start dev server (port 5173)
npm run build   # Production build
npm run preview # Preview production build
```

---

## 🎯 Key Design Decisions

- **Proxy**: Vite dev server proxies `/api/*` to `localhost:5000` — no CORS issues in development
- **Soft Delete**: Books and categories use `isActive: false` instead of hard deletion
- **Stock Management**: Order creation validates and deducts stock atomically; cancellations restore stock
- **Cart Persistence**: Cart is stored in MongoDB (not localStorage) so it persists across devices
- **JWT Storage**: Token stored in `localStorage` with key `bookstore_token`
- **Simulated Payments**: Payment is marked as paid immediately for non-COD methods; COD stays pending until delivery

---

*Built as a Final-Year Engineering Project — MERN Stack BookStore Application*
