import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from root or local directory
const envCandidates = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(__dirname, '../../../.env'),
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../.env')
];
for (const envFile of envCandidates) {
  if (fs.existsSync(envFile)) {
    dotenv.config({ path: envFile });
    break;
  }
}

const dbUrl = process.env.DATABASE_URL;

export const isRealDbConfigured = Boolean(
  dbUrl &&
  !dbUrl.includes('placeholder') &&
  !dbUrl.includes('endpoint.neon.tech') &&
  !dbUrl.includes('user:password')
);

export const sql = isRealDbConfigured
  ? neon(dbUrl)
  : async () => { throw new Error('Database is running in Zero-Config In-Memory Mode'); };

/**
 * Auto-initialize Neon PostgreSQL Database Schema for Authentication & Onevoo OS
 */
export async function initializeDatabase() {
  if (!isRealDbConfigured) {
    console.log('⚡ Zero-Config Mode: Backend running with In-Memory Persistence.');
    console.log('💡 To enable Neon PostgreSQL, update DATABASE_URL in backend/.env with your live connection string.');
    return false;
  }

  console.log('🔄 Initializing Neon Database tables...');
  try {
    // 1. Enable UUID Extension
    await sql`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`;

    // 2. Users Table for Authentication
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT DEFAULT 'creator',
        verification_status TEXT DEFAULT 'approved',
        avatar_url TEXT DEFAULT 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80',
        phone TEXT,
        city TEXT DEFAULT 'Mumbai',
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 3. Creator Profiles Table
    await sql`
      CREATE TABLE IF NOT EXISTS profiles (
        id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        email TEXT NOT NULL,
        full_name TEXT NOT NULL,
        handle TEXT,
        niche TEXT DEFAULT 'Lifestyle & Tech',
        city TEXT DEFAULT 'Mumbai',
        followers_count INT DEFAULT 450000,
        engagement_rate NUMERIC(4,2) DEFAULT 4.8,
        verification_status TEXT DEFAULT 'approved',
        verified_at TIMESTAMPTZ DEFAULT now(),
        bio TEXT DEFAULT 'Creator managed by Onevoo Content Production OS',
        avatar_url TEXT,
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // Ensure columns exist on existing databases
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;`;
    await sql`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;`;

    // 4. User Sessions Table (Persistent Tokens)
    await sql`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 5. Public community events (shown on the opportunities page) with proof & expiration
    await sql`
      CREATE TABLE IF NOT EXISTS community_events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        details TEXT NOT NULL,
        location TEXT NOT NULL,
        event_date DATE NOT NULL,
        event_time TEXT DEFAULT '18:00',
        category TEXT DEFAULT 'Creator Meetup',
        image_url TEXT,
        proof_url TEXT,
        proof_details TEXT,
        organizer_name TEXT DEFAULT 'Community Member',
        organizer_contact TEXT,
        edit_passcode TEXT,
        status TEXT DEFAULT 'active',
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // Ensure backwards compatibility with existing columns
    await sql`ALTER TABLE community_events ADD COLUMN IF NOT EXISTS event_time TEXT DEFAULT '18:00';`;
    await sql`ALTER TABLE community_events ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Creator Meetup';`;
    await sql`ALTER TABLE community_events ADD COLUMN IF NOT EXISTS proof_url TEXT;`;
    await sql`ALTER TABLE community_events ADD COLUMN IF NOT EXISTS proof_details TEXT;`;
    await sql`ALTER TABLE community_events ADD COLUMN IF NOT EXISTS organizer_name TEXT DEFAULT 'Community Member';`;
    await sql`ALTER TABLE community_events ADD COLUMN IF NOT EXISTS organizer_contact TEXT;`;
    await sql`ALTER TABLE community_events ADD COLUMN IF NOT EXISTS edit_passcode TEXT;`;
    await sql`ALTER TABLE community_events ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';`;
    await sql`ALTER TABLE community_events ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();`;

    // 5. Onevoo Deals Table
    await sql`
      CREATE TABLE IF NOT EXISTS onevoo_deals (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        creator_id UUID REFERENCES users(id) ON DELETE CASCADE,
        brand_name TEXT NOT NULL,
        campaign_title TEXT NOT NULL,
        deal_value NUMERIC(12,2) NOT NULL,
        status TEXT DEFAULT 'OPEN',
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 6. Onevoo Milestones Table
    await sql`
      CREATE TABLE IF NOT EXISTS onevoo_milestones (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        deal_id UUID REFERENCES onevoo_deals(id) ON DELETE CASCADE,
        milestone_title TEXT NOT NULL,
        amount NUMERIC(12,2) NOT NULL,
        escrow_state TEXT DEFAULT 'PENDING_ESCROW',
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // =========================================================================
    // v7 ENTERPRISE EXTENSIONS: GLOBAL SCALING, FACTORING, ESG & AI COMPLIANCE
    // =========================================================================

    // 7. FX Hedging Contracts Table
    await sql`
      CREATE TABLE IF NOT EXISTS currency_hedge_contracts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        deal_id UUID,
        deal_title TEXT DEFAULT 'Global Brand Campaign',
        base_currency TEXT NOT NULL DEFAULT 'USD',
        target_currency TEXT NOT NULL DEFAULT 'INR',
        base_amount NUMERIC(14,2) NOT NULL,
        locked_exchange_rate NUMERIC(12,6) NOT NULL,
        actual_rate_settlement NUMERIC(12,6),
        fx_buffer_applied NUMERIC(5,4) DEFAULT 0.0300,
        target_payout_val NUMERIC(14,2),
        buffer_refunded_brand NUMERIC(14,2) DEFAULT 0,
        residual_gain_loss NUMERIC(14,2) DEFAULT 0,
        escrow_settled BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 8. Currency Ledger Entries (Double-Entry Ledger)
    await sql`
      CREATE TABLE IF NOT EXISTS currency_ledger_entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        hedge_contract_id UUID REFERENCES currency_hedge_contracts(id) ON DELETE CASCADE,
        account_name TEXT NOT NULL,
        debit_amount NUMERIC(14,4) NOT NULL DEFAULT 0,
        credit_amount NUMERIC(14,4) NOT NULL DEFAULT 0,
        currency TEXT NOT NULL,
        exchange_rate_applied NUMERIC(12,6) NOT NULL,
        entry_timestamp TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 9. Invoice Factoring Requests Table
    await sql`
      CREATE TABLE IF NOT EXISTS invoice_factoring_requests (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        deal_id UUID,
        deal_title TEXT NOT NULL,
        creator_name TEXT NOT NULL,
        brand_name TEXT NOT NULL,
        invoice_value NUMERIC(12,2) NOT NULL,
        factoring_fee_rate NUMERIC(4,4) DEFAULT 0.0500,
        disbursed_amount NUMERIC(12,2) NOT NULL,
        approval_risk_score INT NOT NULL,
        status TEXT DEFAULT 'APPROVED',
        payout_reference TEXT,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 10. AI Content QA & Safe-Zone Compliance Scans Table
    await sql`
      CREATE TABLE IF NOT EXISTS content_compliance_scans (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        media_title TEXT NOT NULL,
        brand_name TEXT NOT NULL,
        creator_name TEXT DEFAULT 'Tanvi Sharma',
        safe_zone_passed BOOLEAN DEFAULT TRUE,
        exclusivity_passed BOOLEAN DEFAULT TRUE,
        contrast_ratio NUMERIC(4,2) DEFAULT 5.2,
        compliance_score INT DEFAULT 98,
        flagged_competitors TEXT[],
        safe_zone_violations TEXT[],
        certificate_token TEXT,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 11. Enterprise ESG Carbon & Logistics Ledger Table
    await sql`
      CREATE TABLE IF NOT EXISTS esg_carbon_offsets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        production_title TEXT NOT NULL,
        creator_name TEXT NOT NULL,
        brand_name TEXT NOT NULL,
        travel_km NUMERIC(10,2) DEFAULT 0,
        studio_hours NUMERIC(10,2) DEFAULT 0,
        heavy_lights_count INT DEFAULT 0,
        crew_count INT DEFAULT 0,
        shoot_days INT DEFAULT 1,
        total_carbon_kgs NUMERIC(10,2) NOT NULL,
        offset_cost_inr NUMERIC(10,2) NOT NULL,
        certificate_id TEXT NOT NULL,
        status TEXT DEFAULT 'CERTIFIED_GREEN',
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 12. Multi-Party Arbitrated Dispute Cases Table
    await sql`
      CREATE TABLE IF NOT EXISTS escrow_dispute_cases (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        deal_title TEXT NOT NULL,
        brand_name TEXT NOT NULL,
        creator_name TEXT NOT NULL,
        milestone_title TEXT NOT NULL,
        dispute_reason TEXT NOT NULL,
        proposed_refund_ratio NUMERIC(3,2) DEFAULT 0.50,
        escrow_amount NUMERIC(12,2) NOT NULL,
        creator_settlement NUMERIC(12,2),
        brand_refund NUMERIC(12,2),
        status TEXT DEFAULT 'OPENED',
        resolution_notes TEXT,
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 13. Brand Shoot Reel Submissions (Cloudinary CDN + Admin Approval Flow)
    await sql`
      CREATE TABLE IF NOT EXISTS reel_submissions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        creator_name TEXT NOT NULL,
        creator_handle TEXT NOT NULL,
        creator_avatar TEXT,
        creator_email TEXT,
        city TEXT NOT NULL DEFAULT 'Mumbai',
        brand_name TEXT NOT NULL,
        title TEXT NOT NULL,
        caption TEXT NOT NULL,
        payout_display TEXT DEFAULT '₹85,000 Escrow Locked',
        video_url TEXT NOT NULL,
        cloudinary_public_id TEXT,
        thumbnail_url TEXT,
        status TEXT DEFAULT 'PENDING',
        rejection_reason TEXT,
        reviewed_by TEXT,
        reviewed_at TIMESTAMPTZ,
        views_count TEXT DEFAULT '34.2K',
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 14. Persistent In-App & Push Notifications Table
    await sql`
      CREATE TABLE IF NOT EXISTS user_notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        user_email TEXT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT DEFAULT 'reel_status',
        status TEXT DEFAULT 'ACTIVE',
        badge_color TEXT DEFAULT 'var(--accent-purple)',
        reel_id UUID REFERENCES reel_submissions(id) ON DELETE CASCADE,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 15. Emergency Standby Crew Queue Table (v9 Extension)
    await sql`
      CREATE TABLE IF NOT EXISTS emergency_standby_crew (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name TEXT NOT NULL,
        role TEXT NOT NULL,
        city TEXT DEFAULT 'Mumbai',
        proximity_landmark TEXT DEFAULT 'Mehboob Studio (1.2 km away)',
        day_rate NUMERIC(10,2) NOT NULL,
        rating NUMERIC(3,2) DEFAULT 4.95,
        shoots_completed INT DEFAULT 48,
        on_call_today BOOLEAN DEFAULT TRUE,
        gear_spec TEXT NOT NULL,
        avatar_url TEXT DEFAULT 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80',
        phone TEXT DEFAULT '+91 98200 45890',
        status TEXT DEFAULT 'AVAILABLE',
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 16. Conversion & ROI Attribution Matrix Table (v9 Core)
    await sql`
      CREATE TABLE IF NOT EXISTS campaign_conversion_attributions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_name TEXT NOT NULL,
        brand_name TEXT NOT NULL,
        roas NUMERIC(4,2) NOT NULL,
        impressions TEXT DEFAULT '2.4M',
        conversions INT NOT NULL,
        conversion_value_inr NUMERIC(14,2) NOT NULL,
        studio_used TEXT NOT NULL,
        camera_gear TEXT NOT NULL,
        creator_name TEXT NOT NULL,
        take_rate_pct NUMERIC(4,2) DEFAULT 15.00,
        agency_profit_inr NUMERIC(12,2) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 17. Autonomous Dispute Arbitrage Records Table (v10 Core)
    await sql`
      CREATE TABLE IF NOT EXISTS dispute_records (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        deal_title TEXT NOT NULL,
        brand_name TEXT NOT NULL,
        creator_name TEXT NOT NULL,
        milestone_title TEXT NOT NULL,
        reason_text TEXT NOT NULL,
        active_version_number INT DEFAULT 2,
        comments_snapshot JSONB DEFAULT '{"revisions_requested": 4, "contract_limit": 2, "scope_creep_detected": true}'::jsonb,
        status TEXT DEFAULT 'OPEN',
        settlement_split_creator NUMERIC(5,2) DEFAULT 75.00,
        settlement_split_brand NUMERIC(5,2) DEFAULT 25.00,
        escrow_frozen_amount NUMERIC(12,2) NOT NULL DEFAULT 65000,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 19. Creator Verifications & KYC Registry (v13 Core)
    await sql`
      CREATE TABLE IF NOT EXISTS creator_verifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        creator_id UUID REFERENCES users(id) ON DELETE SET NULL,
        creator_email TEXT,
        creator_name TEXT,
        instagram_username TEXT,
        followers_count INT DEFAULT 0,
        engagement_rate NUMERIC(5,2) DEFAULT 0.00,
        media_count INT DEFAULT 0,
        legal_name_on_pan TEXT,
        pan_card_number_encrypted TEXT,
        aadhaar_number_masked VARCHAR(20),
        bank_account_number TEXT,
        ifsc_code TEXT,
        upi_id TEXT,
        selfie_url TEXT,
        kyc_state TEXT DEFAULT 'UNSUBMITTED',
        status TEXT DEFAULT 'NOT_LINKED',
        admin_approved_by TEXT,
        rejection_notes TEXT,
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 20. Legally Binding Digital Signature Ledgers (v13 Core)
    await sql`
      CREATE TABLE IF NOT EXISTS legal_signature_ledgers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        verification_id UUID REFERENCES creator_verifications(id) ON DELETE CASCADE,
        creator_id UUID,
        creator_email TEXT,
        ip_address TEXT DEFAULT '127.0.0.1',
        user_agent TEXT,
        signature_vector_base64 TEXT NOT NULL,
        cryptographic_audit_seal TEXT UNIQUE NOT NULL,
        agreement_type VARCHAR(50) DEFAULT '5_YEAR_GROWTH',
        agreement_terms JSONB DEFAULT '{"term": "5-Year Exclusive", "escrow_protection": "100% Guaranteed", "brand_rev_share": "85/15"}'::jsonb,
        signed_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 16b. Persistent Email OTP Verification Table
    await sql`
      CREATE TABLE IF NOT EXISTS email_otps (
        email TEXT PRIMARY KEY,
        code VARCHAR(16) NOT NULL,
        attempts INTEGER DEFAULT 0,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    // 16c. Escrow Payment Orders & Tax Ledger Table
    await sql`
      CREATE TABLE IF NOT EXISTS payment_orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_ref TEXT UNIQUE NOT NULL,
        gateway_order_id TEXT,
        gateway_payment_id TEXT,
        brand_email TEXT NOT NULL,
        creator_email TEXT,
        deal_title TEXT NOT NULL,
        base_amount_inr NUMERIC(12, 2) NOT NULL,
        gst_amount_inr NUMERIC(12, 2) DEFAULT 0,
        tds_amount_inr NUMERIC(12, 2) DEFAULT 0,
        total_payable_inr NUMERIC(12, 2) NOT NULL,
        creator_net_payout_inr NUMERIC(12, 2) NOT NULL,
        status VARCHAR(40) DEFAULT 'CREATED',
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );
    `;

    console.log('✅ Neon Database Tables verified/created successfully!');

    // 17. Seed Initial Emergency Standby Crew Members
    const existingCrew = await sql`SELECT id FROM emergency_standby_crew LIMIT 1;`;
    if (existingCrew.length === 0) {
      console.log('🌱 Seeding verified Emergency Standby Crew in Neon DB...');
      await sql`
        INSERT INTO emergency_standby_crew (
          full_name, role, city, proximity_landmark, day_rate, rating, shoots_completed, on_call_today, gear_spec, avatar_url, phone, status
        ) VALUES
        (
          'Vikram Aditya',
          'Lead Cinematographer (4K/120fps)',
          'Mumbai',
          'Mehboob Studio (0.8 km away)',
          18000,
          4.98,
          64,
          TRUE,
          'Sony FX3 Cinema Rig + GM 24-70 II + Ninja V+',
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&q=80',
          '+91 98201 11223',
          'AVAILABLE'
        ),
        (
          'Devraj Kashyap',
          'Gaffer & Lighting Master',
          'Mumbai',
          'Bandra Soundstage (1.4 km away)',
          12500,
          4.92,
          52,
          TRUE,
          'Aputure 600d Pro + Nanlite Pavotube II 30X Kit + C-Stands',
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80',
          '+91 98202 33445',
          'AVAILABLE'
        ),
        (
          'Ananya Deshmukh',
          'Celebrity & Commercial MUA Stylist',
          'Mumbai',
          'Khar D. Studio (2.1 km away)',
          15000,
          4.96,
          41,
          TRUE,
          'HD Pro Airbrush Rig + Organic Waterproof Kit',
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80',
          '+91 98203 55667',
          'AVAILABLE'
        ),
        (
          'Sameer Qureshi',
          'Location Sound Recordist & Boom Op',
          'Mumbai',
          'Andheri West (3.0 km away)',
          11000,
          4.90,
          37,
          TRUE,
          'Sound Devices MixPre-6 II + Sennheiser MKH 416 + Tentacle Sync',
          'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&q=80',
          '+91 98204 77889',
          'AVAILABLE'
        );
      `;
    }

    // 18. Remove any legacy demo/seeded fake records so live DB only serves real creator & brand data
    await sql`
      DELETE FROM reel_submissions
      WHERE creator_handle IN ('tanvi.creates', 'arjun.cinematics', 'rhea.studio')
        AND brand_name IN ('Nykaa Beauty Launch', 'Incredible India / Sony Alpha', 'Zara Streetwear Retainer');
    `;
    await sql`
      DELETE FROM campaign_conversion_attributions
      WHERE brand_name IN ('Nykaa Beauty', 'Nike Athletics', 'Tanishq Jewelers', 'Samsung Mobile')
        AND creator_name IN ('Tanvi Sharma', 'Aman Sen', 'Neha Kapoor');
    `;
    await sql`
      DELETE FROM creator_verifications
      WHERE instagram_username IN ('tanvi.creates', 'kabir.visuals')
        AND pan_card_number_encrypted IN ('ABCDE1234F', 'BCDEF5678G');
    `;

    // 19. Ensure Admin Account exists ONLY in non-production environments (no hardcoded credentials in production)
    if (process.env.NODE_ENV !== 'production') {
      const existingUsers = await sql`SELECT id, email FROM users WHERE email = 'admin@onevoo.com';`;
      if (existingUsers.length === 0) {
        const adminPasswordHash = await bcrypt.hash('OnevooAdmin2026!', 10);
        const seededAdmin = await sql`
          INSERT INTO users (email, password_hash, full_name, role, verification_status, city)
          VALUES ('admin@onevoo.com', ${adminPasswordHash}, 'Onevoo Admin Operations', 'admin', 'approved', 'HQ Mumbai')
          RETURNING id, email, full_name;
        `;
        if (seededAdmin[0]) {
          await sql`
            INSERT INTO profiles (id, email, full_name, handle, niche, city, verification_status)
            VALUES (${seededAdmin[0].id}, 'admin@onevoo.com', 'Onevoo Admin Operations', '@onevoo.admin', 'Platform Governance & Escrow', 'HQ Mumbai', 'approved');
          `;
        }
      }
    }

    return true;
  } catch (err) {
    console.error('❌ Error initializing Neon database:', err);
    throw err;
  }
}
