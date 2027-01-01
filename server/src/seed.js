import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Lawyer from './models/Lawyer.js';
import Case from './models/Case.js';
import MasterItem from './models/MasterItem.js';
import CaseRequest from './models/CaseRequest.js';
import AuditLog from './models/AuditLog.js';
import { hashPassword } from './utils/password.js';
import { syncAllLawyerActiveCases } from './utils/syncLawyerCount.js';

function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setHours(10, 30, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

async function seedDatabase() {
  try {
    await connectDB();
    console.log('Clearing existing BSPHCL CCMS collections...');
    await Promise.all([
      Case.deleteMany({}),
      Lawyer.deleteMany({}),
      User.deleteMany({}),
      MasterItem.deleteMany({}),
      CaseRequest.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);

    // 1. Seed Master Data (Courts & Categories)
    await MasterItem.insertMany([
      {
        type: 'court',
        name: 'Patna High Court',
        code: 'PHC',
        description: 'High Court of Judicature at Patna (CWJC / LPA / MJC)',
        isActive: true,
      },
      {
        type: 'court',
        name: 'CGRF',
        code: 'CGRF',
        description: 'Consumer Grievance Redressal Forum (Patna / Gaya / Muzaffarpur)',
        isActive: true,
      },
      {
        type: 'court',
        name: 'Electricity Ombudsman, Bihar',
        code: 'OMB',
        description: 'Statutory Appellate Forum u/s 42(6) Electricity Act, Vidyut Bhawan-II, Patna',
        isActive: true,
      },
      {
        type: 'court',
        name: 'District Court',
        code: 'DIST',
        description: 'Special Electricity Courts (Sec. 135) & District Judge Courts (Land/ROW)',
        isActive: true,
      },
      {
        type: 'category',
        name: 'Billing',
        code: 'BILL',
        description: 'HT/LT Tariff, Sec. 126/135 Assessment, Meter Tampering & Load Enhancement',
        isActive: true,
      },
      {
        type: 'category',
        name: 'Service',
        code: 'SERV',
        description: 'Pension, Gratuity, MACP, Compassionate Appointment & Regularization',
        isActive: true,
      },
      {
        type: 'category',
        name: 'Land/ROW',
        code: 'ROW',
        description: 'Transmission Tower Footing & Right-of-Way Compensation (BSPTCL)',
        isActive: true,
      },
      {
        type: 'category',
        name: 'Tender',
        code: 'TEND',
        description: 'NIT/RDSS Bid Disqualification, Debarment & EPC Contract Disputes',
        isActive: true,
      },
    ]);

    // 2. Seed Panel Lawyers (lawyer@bsphcl.co.in linked to primary Standing Counsel)
    const lawyers = await Lawyer.insertMany([
      {
        fullName: 'Adv. Anand Kumar Ojha',
        phone: '+91 98350 47211',
        email: 'lawyer@bsphcl.co.in',
        barRegNo: 'BR/2490/2006',
        specialty: 'Electricity Act 2003, Patna High Court Writs/LPA, CGRF & Ombudsman',
        courtSpecialization: 'Patna High Court, CGRF & Ombudsman',
        activeCasesCount: 0,
        isActive: true,
      },
      {
        fullName: 'Adv. Vinay Kirti Singh (Sr. Adv.)',
        phone: '+91 94310 28419',
        email: 'vinay.kirti@patnahighcourtbar.in',
        barRegNo: 'BR/1148/1998',
        specialty: 'Constitutional Writs, LPA Appeals & Service Disputes',
        courtSpecialization: 'Patna High Court',
        activeCasesCount: 0,
        isActive: true,
      },
      {
        fullName: 'Adv. Priya Ranjan Mishra',
        phone: '+91 94312 65093',
        email: 'priya.mishra@patnacivilbar.in',
        barRegNo: 'BR/3712/2011',
        specialty: 'Tender Arbitration, BSPGCL & Turnkey EPC Litigation',
        courtSpecialization: 'Patna High Court',
        activeCasesCount: 0,
        isActive: true,
      },
      {
        fullName: 'Adv. Santosh Kumar Tiwary',
        phone: '+91 99341 81725',
        email: 'santosh.tiwary@biharlegal.in',
        barRegNo: 'BR/4205/2014',
        specialty: 'BSPTCL Transmission ROW & Section 135 Special Court',
        courtSpecialization: 'District Court',
        activeCasesCount: 0,
        isActive: true,
      },
      {
        fullName: 'Adv. Meenakshi Sharan',
        phone: '+91 97080 51944',
        email: 'meenakshi.sharan@cgrfpanel.in',
        barRegNo: 'BR/5189/2017',
        specialty: 'CGRF Consumer Grievances, Smart Metering & Billing Assessments',
        courtSpecialization: 'CGRF & Electricity Ombudsman, Bihar',
        activeCasesCount: 0,
        isActive: true,
      },
    ]);

    const demoPasswordHash = hashPassword('password123');
    const demoLawyerProfile = lawyers[0]; // Adv. Anand Kumar Ojha (lawyer@bsphcl.co.in)

    // 3. Seed 4 Role Accounts (+ secondary staff viewer)
    const users = await User.insertMany([
      {
        fullName: 'Rajeshwar Prasad Sinha',
        email: 'superadmin@bsphcl.co.in',
        passwordHash: demoPasswordHash,
        role: 'Super Admin',
        department: 'Law & Vigilance Directorate, Vidyut Bhawan',
        isActive: true,
      },
      {
        fullName: 'Ananya Kumari Verma',
        email: 'admin@bsphcl.co.in',
        passwordHash: demoPasswordHash,
        role: 'Admin',
        department: 'High Court Litigation Cell (BSPHCL)',
        isActive: true,
      },
      {
        fullName: 'Adv. Anand Kumar Ojha',
        email: 'lawyer@bsphcl.co.in',
        passwordHash: demoPasswordHash,
        role: 'Lawyer',
        department: 'Empaneled Standing Counsel (BSPHCL & Subsidiaries)',
        isActive: true,
        lawyerId: demoLawyerProfile._id,
      },
      {
        fullName: 'Vikash Chandra Jha',
        email: 'user@bsphcl.co.in',
        passwordHash: demoPasswordHash,
        role: 'User',
        department: 'Commercial Billing & Revenue Wing (NBPDCL/SBPDCL)',
        isActive: true,
      },
      {
        fullName: 'Sunita Devi (EEE)',
        email: 'sunita.eee@bsphcl.co.in',
        passwordHash: demoPasswordHash,
        role: 'User',
        department: 'Transmission & ROW Wing (BSPTCL)',
        isActive: true,
      },
    ]);

    const superAdmin = users[0];
    const adminUser = users[1];
    const lawyerUser = users[2];
    const staffUser = users[3];

    const today = new Date();

    // 4. Seed 13 Authentic Bihar Power-Sector Legal Cases (all linked to demo Lawyer lawyer@bsphcl.co.in)
    const seedCases = [
      {
        caseNumber: 'CWJC/11482/2025',
        title: 'Braj Kishore Prasad (Retd. Accounts Officer) vs. BSPHCL & Ors. — Revision of Gratuity, Leave Encashment & 3rd MACP Pay Fixation',
        courtName: 'Patna High Court',
        category: 'Service',
        department: 'HR & Administration (BSPHCL)',
        petitioner: 'Braj Kishore Prasad (Retd. Accounts Officer)',
        respondent: 'BSPHCL',
        filingDate: addDays(today, -152),
        status: 'Pending',
        nextHearingDate: addDays(today, 2),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -58),
            courtRoomNo: 'Court Room No. 19',
            remarksSummary: 'Single Bench directed GM (HR & Admin), Vidyut Bhawan to verify 6th/7th PRC pay fixation anomaly and file detailed counter affidavit within four weeks.',
            nextDateGiven: addDays(today, -18),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
          {
            hearingDate: addDays(today, -18),
            courtRoomNo: 'Court Room No. 19',
            remarksSummary: 'Counter affidavit filed on behalf of BSPHCL enclosing Finance Dept. Resolution No. 7566; petitioner granted two weeks to file rejoinder on stagnation increment.',
            nextDateGiven: addDays(today, 2),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'CWJC_11482_2025_Writ_Petition.pdf',
            docType: 'Petition',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cwjc-11482-petition.pdf',
            uploadedBy: adminUser._id,
            uploadedByName: adminUser.fullName,
            approvalStatus: 'Approved',
            reviewRemarks: 'Verified with High Court Cell register.',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -145),
            uploadedAt: addDays(today, -148),
          },
          {
            fileName: 'Counter_Affidavit_HR_MACP_Calculation.pdf',
            docType: 'Counter Affidavit',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cwjc-11482-counter.pdf',
            uploadedBy: lawyerUser._id,
            uploadedByName: lawyerUser.fullName,
            approvalStatus: 'Pending Review',
            uploadedAt: addDays(today, -1),
          },
        ],
      },
      {
        caseNumber: 'CWJC/15904/2025',
        title: 'Ranjit Kumar Paswan vs. BSPHCL & MD, NBPDCL — Compassionate Appointment Claim on Death in Harness of Lineman',
        courtName: 'Patna High Court',
        category: 'Service',
        department: 'HR & Establishment (NBPDCL)',
        petitioner: 'Ranjit Kumar Paswan',
        respondent: 'NBPDCL / BSPHCL',
        filingDate: addDays(today, -118),
        status: 'Pending',
        nextHearingDate: addDays(today, 5),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -42),
            courtRoomNo: 'Court Room No. 07',
            remarksSummary: 'Petitioner challenged rejection under BSPHCL Compassionate Appointment Policy citing minority at time of father’s demise in Darbhanga Circle. Notice issued to NBPDCL.',
            nextDateGiven: addDays(today, -12),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
          {
            hearingDate: addDays(today, -12),
            courtRoomNo: 'Court Room No. 07',
            remarksSummary: 'NBPDCL placed Compassionate Committee minutes dated 18.08.2025 on record; Bench directed verification of family dependency report from DM Darbhanga.',
            nextDateGiven: addDays(today, 5),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'NBPDCL_Compassionate_Committee_Minutes.pdf',
            docType: 'Counter Affidavit',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cwjc-15904-minutes.pdf',
            uploadedBy: adminUser._id,
            uploadedByName: adminUser.fullName,
            approvalStatus: 'Approved',
            reviewRemarks: 'Certified copy from NBPDCL Establishment.',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -11),
            uploadedAt: addDays(today, -12),
          },
        ],
      },
      {
        caseNumber: 'CWJC/18736/2025',
        title: 'M/s Magadh Energy EPC Pvt. Ltd. vs. BSPGCL & BSPHCL — Technical Bid Disqualification in Kajra/Barauni Solar O&M Tender',
        courtName: 'Patna High Court',
        category: 'Tender',
        department: 'Procurement & Generation Wing (BSPGCL)',
        petitioner: 'M/s Magadh Energy EPC Pvt. Ltd.',
        respondent: 'BSPGCL / BSPHCL',
        filingDate: addDays(today, -88),
        status: 'Stayed',
        nextHearingDate: addDays(today, 4),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -36),
            courtRoomNo: 'Court Room No. 04 (DB-I)',
            remarksSummary: 'Division Bench examined NIT Clause 9.2(b) electrical contractor turnover eligibility; interim stay granted against issuance of LoA pending tender evaluation file production.',
            nextDateGiven: addDays(today, -10),
            hearingStatus: 'Stayed',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
          {
            hearingDate: addDays(today, -10),
            courtRoomNo: 'Court Room No. 04 (DB-I)',
            remarksSummary: 'Original Technical Bid Evaluation Sheet placed in sealed cover by Chief Engineer (Projects), BSPGCL; matter listed for final disposal arguments.',
            nextDateGiven: addDays(today, 4),
            hearingStatus: 'Stayed',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'BSPGCL_NIT_07_2025_Tech_Evaluation.pdf',
            docType: 'Tender Record',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cwjc-18736-nit.pdf',
            uploadedBy: adminUser._id,
            uploadedByName: adminUser.fullName,
            approvalStatus: 'Approved',
            reviewRemarks: 'Verified with BSPGCL Procurement Cell.',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -34),
            uploadedAt: addDays(today, -35),
          },
          {
            fileName: 'DB_Interim_Stay_Order_18736.pdf',
            docType: 'Court Order',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cwjc-18736-stay.pdf',
            uploadedBy: lawyerUser._id,
            uploadedByName: lawyerUser.fullName,
            approvalStatus: 'Pending Review',
            uploadedAt: addDays(today, -2),
          },
        ],
      },
      {
        caseNumber: 'CWJC/14219/2025',
        title: 'M/s Patliputra Steel & Rolling Mills Pvt. Ltd. vs. SBPDCL & BSPHCL — Challenge to Section 126 Provisional Assessment & AMG Surcharge',
        courtName: 'Patna High Court',
        category: 'Billing',
        department: 'Commercial Revenue Wing (SBPDCL)',
        petitioner: 'M/s Patliputra Steel & Rolling Mills Pvt. Ltd.',
        respondent: 'SBPDCL / BSPHCL',
        filingDate: addDays(today, -140),
        status: 'Stayed',
        nextHearingDate: addDays(today, 6),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -65),
            courtRoomNo: 'Court Room No. 14',
            remarksSummary: 'Disconnection of 33 kV industrial feeder stayed subject to deposit of 50% of assessed demand (Rs. 48.60 Lakh) within 15 days and current monthly energy bills.',
            nextDateGiven: addDays(today, -21),
            hearingStatus: 'Stayed',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
          {
            hearingDate: addDays(today, -21),
            courtRoomNo: 'Court Room No. 14',
            remarksSummary: 'SBPDCL filed compliance affidavit confirming partial deposit; counsel directed to address maintainability vis-a-vis statutory appeal u/s 127 Electricity Act.',
            nextDateGiven: addDays(today, 6),
            hearingStatus: 'Stayed',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'SBPDCL_HT_126_Assessment_Ledger.pdf',
            docType: 'Billing Ledger',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cwjc-14219-ledger.pdf',
            uploadedBy: adminUser._id,
            uploadedByName: adminUser.fullName,
            approvalStatus: 'Approved',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -20),
            uploadedAt: addDays(today, -22),
          },
        ],
      },
      {
        caseNumber: 'CWJC/7205/2024',
        title: 'Surendra Nath Mishra (Ex-EEE) vs. BSPHCL & CMD — Quashing of 10% Pension Withholding Punishment Order u/r 43(b)',
        courtName: 'Patna High Court',
        category: 'Service',
        department: 'Vigilance & Disciplinary Cell (BSPHCL)',
        petitioner: 'Surendra Nath Mishra (Ex-EEE)',
        respondent: 'BSPHCL',
        filingDate: addDays(today, -310),
        status: 'Disposed',
        nextHearingDate: null,
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -110),
            courtRoomNo: 'Court Room No. 11',
            remarksSummary: 'Arguments heard on Rule 43(b) Bihar Pension Rules inquiry notice and second show-cause reply regarding transformer procurement irregularity.',
            nextDateGiven: addDays(today, -34),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
          {
            hearingDate: addDays(today, -34),
            courtRoomNo: 'Court Room No. 11',
            remarksSummary: 'Writ petition disposed granting liberty to petitioner to avail statutory Board appeal within 30 days; Board directed to pass reasoned order within 3 months.',
            nextDateGiven: null,
            hearingStatus: 'Disposed',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'CWJC_7205_Final_Judgment_Order.pdf',
            docType: 'Court Order',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cwjc-7205-judgment.pdf',
            uploadedBy: lawyerUser._id,
            uploadedByName: lawyerUser.fullName,
            approvalStatus: 'Approved',
            reviewRemarks: 'Final disposal recorded.',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -32),
            uploadedAt: addDays(today, -33),
          },
        ],
      },
      {
        caseNumber: 'LPA/418/2026',
        title: 'BSPHCL & NBPDCL vs. M/s Mithila Cold Storage & Ors. — Letters Patent Appeal Against Single-Bench Order Directing DPS Waiver & Refund',
        courtName: 'Patna High Court',
        category: 'Billing',
        department: 'Commercial Billing & Revenue Wing (NBPDCL)',
        petitioner: 'BSPHCL & NBPDCL',
        respondent: 'M/s Mithila Cold Storage & Ors.',
        filingDate: addDays(today, -45),
        status: 'Pending',
        nextHearingDate: addDays(today, 3),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -25),
            courtRoomNo: 'Court Room No. 02 (DB-I)',
            remarksSummary: 'I.A. for condonation of delay allowed; Division Bench issued notice to respondent consumer on stay petition against Single-Bench order in CWJC/8910/2024.',
            nextDateGiven: addDays(today, -8),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
          {
            hearingDate: addDays(today, -8),
            courtRoomNo: 'Court Room No. 02 (DB-I)',
            remarksSummary: 'Writ records tagged; NBPDCL counsel placed BERC Tariff Order 2024-25 Clause 7.4 on Delayed Payment Surcharge. Listed for admission and interim stay.',
            nextDateGiven: addDays(today, 3),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'LPA_418_2026_Memo_of_Appeal.pdf',
            docType: 'Petition',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/lpa-418-appeal.pdf',
            uploadedBy: lawyerUser._id,
            uploadedByName: lawyerUser.fullName,
            approvalStatus: 'Approved',
            reviewRemarks: 'Approved by Chief Legal Advisor.',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -24),
            uploadedAt: addDays(today, -25),
          },
        ],
      },
      {
        caseNumber: 'LPA/289/2026',
        title: 'BSPTCL & BSPHCL vs. Kamleshwar Mahto & 11 Ors. — LPA Challenging Single-Bench Direction for Outsourced Switchboard Operator Regularization',
        courtName: 'Patna High Court',
        category: 'Service',
        department: 'HR & Establishment (BSPTCL)',
        petitioner: 'BSPTCL & BSPHCL',
        respondent: 'Kamleshwar Mahto & 11 Ors.',
        filingDate: addDays(today, -60),
        status: 'Stayed',
        nextHearingDate: addDays(today, 13),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -30),
            courtRoomNo: 'Court Room No. 03 (DB-II)',
            remarksSummary: 'Operation of impugned Single-Bench judgment stayed pending disposal of LPA in light of Umadevi Constitution Bench principles; respondents granted 4 weeks for reply.',
            nextDateGiven: addDays(today, 13),
            hearingStatus: 'Stayed',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'LPA_289_Stay_Order_DB.pdf',
            docType: 'Court Order',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/lpa-289-stay.pdf',
            uploadedBy: lawyerUser._id,
            uploadedByName: lawyerUser.fullName,
            approvalStatus: 'Approved',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -28),
            uploadedAt: addDays(today, -29),
          },
        ],
      },
      {
        caseNumber: 'CGRF/PAT/318/2026',
        title: 'M/s Hotel Maurya Residency (Kankarbagh) vs. EEE, PESU (East) / SBPDCL — NDS-II Load Enhancement & Security Deposit Adjustment',
        courtName: 'CGRF',
        category: 'Billing',
        department: 'PESU East Commercial Wing (SBPDCL)',
        petitioner: 'M/s Hotel Maurya Residency',
        respondent: 'SBPDCL (PESU East)',
        filingDate: addDays(today, -38),
        status: 'Pending',
        nextHearingDate: addDays(today, 1),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -19),
            courtRoomNo: 'CGRF Patna Bench, Vidyut Bhawan-II',
            remarksSummary: 'Forum directed PESU (East) to produce 12-month maximum demand recording sheet, sanctioned 120 kVA DTR feasibility note, and security deposit interest credit statement.',
            nextDateGiven: addDays(today, 1),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'PESU_East_Consumer_Billing_Ledger.pdf',
            docType: 'Billing Ledger',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cgrf-pat-318-ledger.pdf',
            uploadedBy: adminUser._id,
            uploadedByName: adminUser.fullName,
            approvalStatus: 'Approved',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -15),
            uploadedAt: addDays(today, -16),
          },
        ],
      },
      {
        caseNumber: 'CGRF/MUZ/194/2026',
        title: 'M/s Tirhut Dal & Flour Mills vs. EEE, Electric Supply Division Muzaffarpur (Urban) / NBPDCL — Meter Tampering & Slow-Meter Assessment',
        courtName: 'CGRF',
        category: 'Billing',
        department: 'Muzaffarpur Supply Circle (NBPDCL)',
        petitioner: 'M/s Tirhut Dal & Flour Mills',
        respondent: 'NBPDCL',
        filingDate: addDays(today, -54),
        status: 'Pending',
        nextHearingDate: addDays(today, 5),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -22),
            courtRoomNo: 'CGRF Muzaffarpur Zonal Bench',
            remarksSummary: 'NBPDCL MRT Wing directed to file NABL-calibrated meter testing lab report and CT/PT tamper-event MRI log to substantiate 6-month average billing assessment.',
            nextDateGiven: addDays(today, 5),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'MRT_Muzaffarpur_Meter_Test_Report.pdf',
            docType: 'Billing Ledger',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cgrf-muz-194-mrt.pdf',
            uploadedBy: lawyerUser._id,
            uploadedByName: lawyerUser.fullName,
            approvalStatus: 'Pending Review',
            uploadedAt: addDays(today, -1),
          },
        ],
      },
      {
        caseNumber: 'CGRF/GAY/105/2025',
        title: 'Prof. Ramashray Singh vs. EEE, Electric Supply Division Gaya (Urban) / SBPDCL — Domestic Arrear Rectification & Smart Meter Credit',
        courtName: 'CGRF',
        category: 'Billing',
        department: 'Gaya Supply Circle (SBPDCL)',
        petitioner: 'Prof. Ramashray Singh',
        respondent: 'SBPDCL',
        filingDate: addDays(today, -175),
        status: 'Disposed',
        nextHearingDate: null,
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -46),
            courtRoomNo: 'CGRF Gaya Zonal Bench',
            remarksSummary: 'SBPDCL filed compliance report reflecting revised credit of Rs. 34,820/- into consumer smart prepaid meter account; grievance satisfied and case disposed.',
            nextDateGiven: null,
            hearingStatus: 'Disposed',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'CGRF_Gaya_105_Final_Compliance.pdf',
            docType: 'Court Order',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/cgrf-gay-105-order.pdf',
            uploadedBy: adminUser._id,
            uploadedByName: adminUser.fullName,
            approvalStatus: 'Approved',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -45),
            uploadedAt: addDays(today, -45),
          },
        ],
      },
      {
        caseNumber: 'OMB/PAT/47/2026',
        title: 'M/s Nalanda Cold Chain Agro Pvt. Ltd. vs. SBPDCL & CGRF Patna — Statutory Appeal u/s 42(6) Challenging Power Factor Capacitor Surcharge',
        courtName: 'Electricity Ombudsman, Bihar',
        category: 'Billing',
        department: 'Regulatory & Tariff Cell (SBPDCL)',
        petitioner: 'M/s Nalanda Cold Chain Agro Pvt. Ltd.',
        respondent: 'SBPDCL / BSPHCL',
        filingDate: addDays(today, -72),
        status: 'Pending',
        nextHearingDate: addDays(today, 4),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -35),
            courtRoomNo: 'Office of Electricity Ombudsman, Vidyut Bhawan-II',
            remarksSummary: 'Appeal admitted against CGRF Patna order; original CGRF record summoned and SBPDCL directed to file BERC Tariff Order applicability note.',
            nextDateGiven: addDays(today, -11),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
          {
            hearingDate: addDays(today, -11),
            courtRoomNo: 'Office of Electricity Ombudsman, Vidyut Bhawan-II',
            remarksSummary: 'Part-heard submissions on kVAh billing vs. lagging power factor surcharge during seasonal cold storage shutdown; fixed for appellant rejoinder.',
            nextDateGiven: addDays(today, 4),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'Ombudsman_47_CGRF_Lower_Record.pdf',
            docType: 'Court Order',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/omb-47-record.pdf',
            uploadedBy: lawyerUser._id,
            uploadedByName: lawyerUser.fullName,
            approvalStatus: 'Approved',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -10),
            uploadedAt: addDays(today, -11),
          },
        ],
      },
      {
        caseNumber: 'SPL/ELEC/214/2025',
        title: 'SBPDCL (through AEE, Patna City / PESU) vs. Md. Aftab Alam — Section 135 Electricity Act Power Theft & Assessment (Rs. 9.45 Lakh)',
        courtName: 'District Court',
        category: 'Billing',
        department: 'Anti-Theft & Vigilance Cell (SBPDCL)',
        petitioner: 'SBPDCL (through AEE, Patna City)',
        respondent: 'Md. Aftab Alam',
        filingDate: addDays(today, -125),
        status: 'Pending',
        nextHearingDate: addDays(today, 7),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -40),
            courtRoomNo: 'Special Court (Electricity), Civil Court Patna',
            remarksSummary: 'STF inspection seizure memo (Chowk P.S. Case No. 412/2025) and Section 135 civil liability sheet exhibited; accused sought time to deposit compounding fee.',
            nextDateGiven: addDays(today, 7),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'Sec135_FIR_Seizure_Assessment_Sheet.pdf',
            docType: 'Billing Ledger',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/spl-elec-214-fir.pdf',
            uploadedBy: adminUser._id,
            uploadedByName: adminUser.fullName,
            approvalStatus: 'Approved',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -39),
            uploadedAt: addDays(today, -40),
          },
        ],
      },
      {
        caseNumber: 'MISC/ROW/83/2025',
        title: 'Ramchandra Rai & 6 Ors. vs. BSPTCL & BSPHCL — 220 kV Bihta–Khagaul Transmission Tower & ROW Compensation u/s 16(3) Telegraph Act',
        courtName: 'District Court',
        category: 'Land/ROW',
        department: 'Transmission & ROW Wing (BSPTCL)',
        petitioner: 'Ramchandra Rai & 6 Ors.',
        respondent: 'BSPTCL / BSPHCL',
        filingDate: addDays(today, -195),
        status: 'Pending',
        nextHearingDate: addDays(today, 14),
        lawyerId: demoLawyerProfile._id,
        lawyerName: demoLawyerProfile.fullName,
        createdBy: adminUser._id,
        hearings: [
          {
            hearingDate: addDays(today, -52),
            courtRoomNo: 'District Judge Court, Danapur (Patna)',
            remarksSummary: 'BSPTCL placed Circle Officer Bihta MVR land valuation and 85% tower-base compensation disbursement receipts on record under MoP ROW Guidelines.',
            nextDateGiven: addDays(today, -15),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
          {
            hearingDate: addDays(today, -15),
            courtRoomNo: 'District Judge Court, Danapur (Patna)',
            remarksSummary: 'Examination-in-chief of BSPTCL Project Engineer (Transmission) completed; matter adjourned for petitioner cross-examination on corridor width compensation.',
            nextDateGiven: addDays(today, 14),
            hearingStatus: 'Pending',
            updatedBy: lawyerUser._id,
            updatedByName: lawyerUser.fullName,
          },
        ],
        documents: [
          {
            fileName: 'Bihta_Khagaul_220kV_Tower_ROW_Valuation.pdf',
            docType: 'Other',
            fileUrl: 'https://records.bsphcl-ccms.internal/docs/misc-row-83-valuation.pdf',
            uploadedBy: adminUser._id,
            uploadedByName: adminUser.fullName,
            approvalStatus: 'Approved',
            reviewedBy: adminUser._id,
            reviewedAt: addDays(today, -50),
            uploadedAt: addDays(today, -52),
          },
        ],
      },
    ];

    const insertedCases = await Case.insertMany(seedCases);
    await syncAllLawyerActiveCases();

    // 5. Seed Case Requests from User (Staff/Viewer)
    await CaseRequest.insertMany([
      {
        proposedCaseNumber: 'CGRF/PAT/509/2026',
        title: 'M/s Vaishali Cold Storage vs. EEE, Hajipur / NBPDCL — Peak Hour Billing Penalty & CT Ratio Dispute',
        courtName: 'CGRF',
        category: 'Billing',
        petitioner: 'M/s Vaishali Cold Storage',
        respondent: 'NBPDCL',
        urgency: 'Urgent',
        summary: 'Notice received from CGRF Patna/Muzaffarpur camp with 10-day deadline to submit CT/PT testing ledger and billing history.',
        submittedBy: staffUser._id,
        submittedByName: staffUser.fullName,
        department: staffUser.department,
        status: 'Pending',
      },
      {
        proposedCaseNumber: 'CWJC/14219/2025',
        title: 'M/s Patliputra Steel & Rolling Mills Pvt. Ltd. vs. SBPDCL & BSPHCL',
        courtName: 'Patna High Court',
        category: 'Billing',
        petitioner: 'M/s Patliputra Steel & Rolling Mills Pvt. Ltd.',
        respondent: 'SBPDCL / BSPHCL',
        urgency: 'Normal',
        summary: 'Commercial billing wing forwarded High Court writ notice u/s 126 Electricity Act for standing counsel assignment.',
        submittedBy: staffUser._id,
        submittedByName: staffUser.fullName,
        department: staffUser.department,
        status: 'Approved',
        adminRemarks: 'Registered and assigned to Adv. Anand Kumar Ojha (Standing Counsel).',
        reviewedBy: adminUser._id,
        reviewedAt: addDays(today, -135),
        createdCaseId: insertedCases[3]._id,
      },
    ]);

    // 6. Seed System Audit Logs
    await AuditLog.insertMany([
      {
        actorId: superAdmin._id,
        actorName: superAdmin.fullName,
        actorRole: superAdmin.role,
        action: 'MASTER_DATA_UPDATED',
        entityType: 'MasterItem',
        details: 'Configured Courts (Patna High Court, CGRF, Electricity Ombudsman Bihar, District Court) and Litigation Categories.',
        createdAt: addDays(today, -5),
      },
      {
        actorId: adminUser._id,
        actorName: adminUser.fullName,
        actorRole: adminUser.role,
        action: 'LAWYER_ASSIGNED',
        entityType: 'Case',
        entityId: insertedCases[5]._id.toString(),
        details: 'Assigned Adv. Anand Kumar Ojha to LPA/418/2026 (BSPHCL & NBPDCL vs. M/s Mithila Cold Storage).',
        createdAt: addDays(today, -3),
      },
      {
        actorId: lawyerUser._id,
        actorName: lawyerUser.fullName,
        actorRole: lawyerUser.role,
        action: 'DOCUMENT_UPLOADED',
        entityType: 'Document',
        entityId: insertedCases[2]._id.toString(),
        details: 'Uploaded "DB_Interim_Stay_Order_18736.pdf" (Court Order) on CWJC/18736/2025 [Pending Review].',
        createdAt: addDays(today, -2),
      },
      {
        actorId: lawyerUser._id,
        actorName: lawyerUser.fullName,
        actorRole: lawyerUser.role,
        action: 'HEARING_UPDATED',
        entityType: 'Case',
        entityId: insertedCases[0]._id.toString(),
        details: 'Logged Patna High Court Room No. 19 hearing remark on CWJC/11482/2025.',
        createdAt: addDays(today, -1),
      },
      {
        actorId: staffUser._id,
        actorName: staffUser.fullName,
        actorRole: staffUser.role,
        action: 'CASE_REQUEST_SUBMITTED',
        entityType: 'CaseRequest',
        details: 'Submitted Urgent case request for M/s Vaishali Cold Storage vs. NBPDCL (CGRF/PAT/509/2026).',
        createdAt: addDays(today, 0),
      },
    ]);

    const updatedLawyers = await Lawyer.find().lean();
    console.log(
      `Seeded ${users.length} users, ${updatedLawyers.length} lawyers, and ${insertedCases.length} Bihar power-sector cases (all assigned to ${demoLawyerProfile.email}).`
    );
    for (const l of updatedLawyers) {
      console.log(` - ${l.fullName} (${l.email}): ${l.activeCasesCount} active case(s)`);
    }
    console.log('Seed completed cleanly.');
  } finally {
    await mongoose.connection.close();
  }
}

seedDatabase()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
