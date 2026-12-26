# ClinicFlow — Multi-Clinic SaaS Web App (₹0 Free Live Deploy Guide)

Ek hi **single Web App URL** par unlimited SEO / GMB clinic clients manage karein:
- **Super Admin Panel (`/admin`)**: Aapka agency login — unlimited clinics banayein + auto Doctor/Assistant logins banayein
- **Clinic Dashboard (`/dashboard`)**: Har doctor/assistant ka alag secure login (data strictly isolated)
- **Public GMB Booking Link (`/book/[slug]`)**: Har clinic ke Google Business Profile par lagane ke liye
- **Daily Morning Digest & 15-Day Auto Follow-Ups**: Automatic daily emails via free GitHub Actions cron!

---

## Total Cost (Shuruat me ₹0 Free Forever!)
| Service | Free Tier Limit | Use |
|---|---|---|
| **Vercel** | Free hobby hosting + HTTPS | Live Web App URL (`*.vercel.app`) |
| **Supabase** | 500 MB DB + 50,000 Auth users | Multi-clinic database & logins |
| **Resend** | 3,000 free emails/month (100/day) | Doctor digest, follow-ups, GMB reviews |
| **Gemini API** | Free tier | Photo upload → AI auto-fill (OCR) |
| **GitHub Actions** | Free cron | Daily morning digest + 15-day follow-up trigger |

---

## Step 1: Supabase Database Banayein (3 Minutes)
1. [supabase.com](https://supabase.com) par free account banakar **New Project** create karein.
2. Left menu → **SQL Editor → New Query** kholein.
3. Iss project ke [supabase/schema.sql](supabase/schema.sql) ka pura code paste karke **Run** dabayein.
4. **Authentication → Users → Add user → Create new user** se apna **agency email & password** banayein.
   - Created user ka **UUID** copy karein.
   - SQL Editor me yeh query run karein (apna UUID aur email replace karke):
     ```sql
     insert into public.profiles (id, email, full_name, role, clinic_id)
     values ('PASTE-UUID-HERE', 'your-agency@gmail.com', 'Agency Admin', 'super_admin', null);
     ```
5. **Project Settings → API** se yeh 3 values copy karein:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` *(secret! Sirf server env me daalein)*

---

## Step 2: Free Email Key (Resend) & Free Photo OCR Key (Gemini) (2 Minutes)
1. [resend.com](https://resend.com) par free account banakar **API Keys → Create API Key** se `RESEND_API_KEY` copy karein.
   - Note: Free test mode (`onboarding@resend.dev`) sirf aapke verified email pe send karta hai. Real clinics ke patients ko email bhejne ke liye jab aap domain loge (Step 5), tab Resend me apna domain verify kar lena!
2. [aistudio.google.com/apikey](https://aistudio.google.com/apikey) se free `GEMINI_API_KEY` copy karein (Photo AI Scan ke liye).

---

## Step 3: Live Deploy on Vercel (3 Minutes)
1. Iss folder (`clinic-saas-app`) ko apne **GitHub** repo par upload/push karein.
2. [vercel.com](https://vercel.com) par GitHub se login karein → **Add New Project** → apna repo select karein.
3. **Environment Variables** me yeh keys add karein:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RESEND_API_KEY`
   - `EMAIL_FROM` (e.g., `ClinicFlow <onboarding@resend.dev>`)
   - `GEMINI_API_KEY`
   - `CRON_SECRET` (koi bhi long random string)
   - `NEXT_PUBLIC_APP_URL` (deploy ke baad milne wala `https://your-app.vercel.app` URL daal kar 1 baar redeploy karein!)
4. **Deploy** click karein → Aapka live SaaS Web App ready!

---

## Step 4: Daily Auto-Emails Cron ON Karein (2 Minutes — Free!)
1. Apne GitHub repo me jayein → **Settings → Secrets and variables → Actions → New repository secret**:
   - `APP_URL` = `https://your-app.vercel.app` (trailing slash ke bina)
   - `CRON_SECRET` = wahi secret jo Vercel me daala tha
2. `.github/workflows/daily-automation.yml` already iss project me hai — har roz subah **8:30 AM IST** par automatically:
   - Sabhi active clinics ke Doctors + Assistants ko daily digest jayega
   - Sabhi 15-day (ya custom days) overdue patients ko follow-up reminder jayega!
3. Test karne ke liye GitHub → **Actions → Daily Clinic Automation → Run workflow** click kar sakte ho.

---

## Step 5: Baad Me Custom Domain Kaise Lagayein? (2 Minutes!)
Jab clients se accha response aa jaye:
1. `.com` ya `.in` domain buy karein (₹500–800/yr).
2. **Vercel → Project Settings → Domains → Add Domain** par apna domain add karein aur DNS record update karein.
3. Vercel env `NEXT_PUBLIC_APP_URL` aur GitHub secret `APP_URL` ko new domain par update karein.
4. **Resend → Domains** me apna domain verify karein aur `EMAIL_FROM` ko `noreply@yourdomain.com` set kar dein — ab sabhi clinics aur unke patients ko **aapke brand name** se emails jayenge!
