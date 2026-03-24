# AUCE Attendance Portal

A modern, high-performance attendance management and tracking system built specifically for the **Andhra University College of Engineering (AUCE)**. 

## Key Differences From Traditional Attendance Calculators

Unlike traditional "attendance calculator" websites—where users simply type in arbitrary numbers to guess their percentages—this portal is a **fully authenticated, secure, and centralized tracking ecosystem**. 

1. **Not a Calculator, a Record System**: Attendance is permanently logged into a structured cloud database rather than temporarily calculated on the client side.
2. **Strictly Role-Based Architecture**: 
   - **Students** can only view their own live, verified attendance statistics and progress rings.
   - **Class Representatives (CRs)** hold elevated privileges to officially mark and submit daily attendance for their specific assigned sections.
   - **Super Admins / Faculty** have a command center to assign CR roles, monitor section-wide analytics, and mass-upload student rosters.
3. **Data Integrity & Exporting**: Provides native tools for Admins and CRs to export verified attendance sheets into beautifully formatted **PDF** and **Excel (.xlsx)** reports for faculty review.

## Core Features

- **Secure Onboarding**: Features an automated CSV/Excel roster upload system. Students "claim" their pre-uploaded accounts using their College ID and a custom phone-linked password.
- **Password Recovery Pipeline**: Fully self-service password resets through email (Resend integration) or system-generated admin links.
- **Real-Time Dashboards**: Powered by Next.js 14 and React Server Components, offering zero-latency calculation of complex attendance fractions and "safe-to-miss" metrics.
- **Premium UI / UX**: Adheres to a strict, modern monochrome design system built with TailwindCSS and Framer Motion for glassy, cinematic micro-animations and interactions.
- **High Concurrency Optimization**: Configured to flawlessly sustain high-volume parallel connections (500+ users hitting the server simultaneously during class checkout).

## Technology Stack

- **Framework**: Next.js 14 (App Router)
- **Database & Auth**: Supabase (PostgreSQL + GoTrue Auth)
- **Styling**: TailwindCSS
- **Animations**: Framer Motion
- **Exports**: `jspdf`, `jspdf-autotable`, `xlsx`
- **Email**: Resend

## Local Development

To run this project locally:

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

For performance testing mimicking a production environment:

```bash
npm run build
npm start
```
