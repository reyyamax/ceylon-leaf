# 🍃 Ceylon Leaf — Artisanal Sri Lankan Tea Storefront

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

**Ceylon Leaf** (*"A slower kind of tea"*) is a cross-platform e-commerce storefront built with **React Native (Expo)**, **TypeScript**, and **Supabase**. Designed for small-batch Sri Lankan teas, it features a calm editorial shopping experience across web and mobile—complete with mood-based browsing, category filtering, a live shopping bag, cash-on-delivery checkout, and order tracking.

---

## ✨ Key Features

- **Curated Editorial Home Screen:** Hero showcase, mood-based tea discovery (*Bright & brisk*, *Soft & calming*, *Warm & spiced*), and a *Favourites* selection.
- **Interactive Shop & Filtering:** Browse 18+ tea blends with instant keyword search and category pills (*All*, *Black tea*, *Green tea*, *White tea*, *Herbal tea*, *Spiced tea*, *Flavoured tea*).
- **Shopping Bag & Live Totals:** Adjust quantities, remove items, view free-delivery threshold progress, and see real-time subtotal, delivery, and total calculations in LKR.
- **Seamless Checkout & Confirmation:** Simple cash-on-delivery checkout form with full name, mobile number, and delivery address, leading to a confirmation screen with a unique order reference ID.
- **Order Tracking:** Dedicated **Orders** view showing order references, dates, item breakdowns, totals, and live order statuses (*Received*).
- **Supabase Backend:** Powered by Supabase for authentication, product catalog, order persistence, and image storage (with SQL schemas and migrations included in `supabase/`).
- **Admin Screen:** Built-in admin workspace for managing store products and orders.

---

## 🛠️ Tech Stack

- **Frontend / Mobile:** React Native, Expo, TypeScript, React Navigation
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage)
- **Icons & Styling:** `@expo/vector-icons` (Ionicons), custom theme & design tokens
- **Build & Tooling:** EAS (`eas.json`), npm, Git & GitHub

---

## 📸 Screenshots

### Home Screen
![Home Hero](screenshots/home%20hero.png)
![Home Favourites](screenshots/homee%20favourite.png)

### Shop & Collection
![Shop Collection](screenshots/shop%20collection.png)

### Shopping Bag
![Shopping Bag](screenshots/shopp%20%20bag.png)

### Checkout & Order Confirmation
![Checkout](screenshots/checkout.png)
![Order Confirmation](screenshots/order%20conformation.png)

### Orders History
![Your Orders](screenshots/your%20order.png)

---

## ⚙️ Local Setup

1. **Clone the repository**
   ```bash
   git clone [https://github.com/reyyamax/ceylon-leaf.git](https://github.com/reyyamax/ceylon-leaf.git)
   cd ceylon-leaf
