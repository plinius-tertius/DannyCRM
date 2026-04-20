# Product Requirements Document: Lightweight CRM

**Status:** Draft
**Version:** 1.0
**Last updated:** April 20, 2026
**Owner:** Product

---

## 1. Overview

A lightweight CRM that gives individual sales reps a place to manage contacts, track deals through a simple pipeline, and capture call context — and gives sales managers an at-a-glance view of team performance.

The goal of v1 is to cover the core sales workflow end-to-end (contact → deal → stage progression → close) without the complexity, cost, or onboarding overhead of enterprise tools like Salesforce or HubSpot.

## 2. Problem statement

Small sales teams today either (a) track their pipeline in spreadsheets that quickly go stale and offer no visibility for managers, or (b) adopt heavyweight CRMs that require significant setup, training, and admin overhead. Reps lose context between calls, managers can't see pipeline health without manually chasing updates, and deals fall through the cracks.

## 3. Goals and non-goals

**Goals**

- Enable a sales rep to manage their full pipeline (contacts, deals, notes, stages) from a single interface.
- Give sales managers a real-time view of team pipeline health without requiring reps to file separate reports.
- Ship an MVP that a new user can become productive on in under 10 minutes.

**Non-goals (v1)**

- Email integration, calendar sync, or automated logging of calls/emails.
- Marketing automation, lead scoring, or campaign management.
- Custom fields, custom pipeline stages, or custom objects.
- Mobile-native applications (responsive web only for v1).
- Advanced reporting, forecasting, or revenue attribution.

## 4. Target users

**Primary persona — Sales rep ("Sam")**
An individual contributor managing 20–100 active deals. Needs to quickly log new prospects, update deal status after calls, and retrieve context before the next conversation. Values speed and low friction above configurability.

**Secondary persona — Sales manager ("Morgan")**
Manages a team of 3–10 reps. Needs visibility into team pipeline without pestering reps for updates. Uses the dashboard as a daily check-in and as the basis for 1:1s.

## 5. User stories

| ID | Role | Story |
|----|------|-------|
| US-1 | Sales rep | I want to create, edit, and delete contacts so I can keep my prospect list up to date. |
| US-2 | Sales rep | I want to create deals linked to a contact so I can track my pipeline. |
| US-3 | Sales rep | I want to move deals through stages (New, Qualified, Won, Lost) so I can see where each deal stands. |
| US-4 | Sales rep | I want to add notes to a contact or deal so I don't lose context between calls. |
| US-5 | Sales manager | I want to see a dashboard with total deals by stage so I can track team performance at a glance. |

## 6. Functional requirements

### 6.1 Contacts (US-1)

A contact represents a person a rep is prospecting or in conversation with.

**Fields**
- Full name (required)
- Email (optional, validated format)
- Phone (optional)
- Company (optional, free text)
- Job title (optional)
- Owner (auto-set to the creating rep)
- Created / updated timestamps (auto)

**Behavior**
- Reps can create a contact from a "New contact" action accessible from the contact list and the global nav.
- Reps can edit any field on a contact they own.
- Reps can delete a contact they own. Deleting a contact with linked deals prompts a confirmation and either (a) deletes the deals with it or (b) is blocked — see open question Q1.
- The contact list supports search by name, email, and company, and sort by name, created date, and updated date.
- Managers can view (read-only in v1) contacts owned by any rep on their team.

### 6.2 Deals (US-2)

A deal represents a potential sale tied to a specific contact.

**Fields**
- Deal name (required)
- Linked contact (required — a deal cannot exist without a contact)
- Amount (numeric, optional)
- Stage (enum: New, Qualified, Won, Lost — defaults to New)
- Expected close date (optional)
- Owner (auto-set to the creating rep)
- Created / updated timestamps (auto)
- Stage-changed timestamp (auto, updated whenever stage changes)

**Behavior**
- Reps create a deal either from a contact's detail page (contact pre-filled) or from a global "New deal" action (contact picker required).
- A deal must always reference exactly one contact. The contact link is editable.
- Reps can edit or delete any deal they own.
- Deleting a linked contact behavior is covered in §6.1.

### 6.3 Deal stages and pipeline (US-3)

**Stages (fixed in v1):** New → Qualified → Won / Lost

**Behavior**
- Stage is editable from (a) the deal detail view via a dropdown and (b) a kanban-style pipeline board via drag-and-drop.
- Any stage can transition to any other stage (no enforced linear progression in v1) — this lets reps correct mistakes without a workaround.
- Every stage change is logged in an activity history on the deal (timestamp, from-stage, to-stage, user).
- Won and Lost are terminal in the sense that they are excluded from "active pipeline" views by default, but deals in those stages can still be edited or reopened.

### 6.4 Notes (US-4)

**Fields**
- Body (required, rich-text-lite: line breaks, bold, italic, links)
- Author (auto)
- Created timestamp (auto)
- Parent (either a contact or a deal — exactly one)

**Behavior**
- Notes appear as a timeline on both contact and deal detail pages, newest first.
- A note attached to a deal is visible on the deal only, not automatically on the linked contact (and vice versa) — reps decide where context belongs.
- Notes are editable and deletable by their author. Managers can view all notes on their team's records but cannot edit or delete them.
- Notes are not versioned in v1; editing replaces the content.

### 6.5 Manager dashboard (US-5)

A single dashboard view accessible to users with the "manager" role.

**Components**
- **Deals by stage** — a bar or column chart showing deal counts in each of the four stages, across the manager's team. Clicking a stage drills into the list of deals in that stage.
- **Pipeline value by stage** — summed deal amounts per stage (excludes deals without an amount; those are counted in a separate "unvalued" tally).
- **Team leaderboard** — reps ranked by number of deals in Won stage this month. Secondary metric: total Won amount.
- **Filters** — by rep, by date range (default: current month), with sensible presets (this month, last month, quarter-to-date).

**Behavior**
- Dashboard data updates in near-real-time (≤ 60s lag is acceptable for v1).
- Reps see a simplified personal version of this dashboard scoped to their own deals. (This is a v1 bonus — not required for US-5 but a small lift once the manager version exists.)

### 6.6 Roles and permissions

Two roles in v1: **Rep** and **Manager**.
- Reps can CRUD their own contacts, deals, and notes.
- Managers inherit rep permissions plus read access to all records owned by their team and access to the manager dashboard.
- Admin functions (inviting users, assigning managers) are out of scope for v1 and will be handled via a simple admin config or direct database action.

## 7. Non-functional requirements

- **Performance:** contact list and deal list load in under 1 second for up to 5,000 records per user.
- **Availability:** 99.5% monthly uptime target for v1.
- **Security:** all data encrypted in transit (TLS) and at rest. Users authenticate via email + password with standard password hygiene (hashing, rate-limited login, reset flow).
- **Audit:** stage changes and deletions are logged with actor and timestamp for at least 90 days.
- **Accessibility:** core flows (list, create, edit, stage change) meet WCAG 2.1 AA.
- **Responsive:** the web app is usable on tablet and mobile browsers, though v1 is optimized for desktop.

## 8. Success metrics

- **Activation:** % of invited users who create at least one contact and one deal within 7 days. Target: 70%.
- **Weekly active usage:** % of activated users who log in at least 3 days in a given week. Target: 60%.
- **Pipeline hygiene:** % of active deals with a stage change or note in the last 14 days. Target: 75%. (This is the signal that reps are actually using the tool rather than abandoning it.)
- **Manager engagement:** % of managers who view the dashboard at least weekly. Target: 80%.

## 9. Milestones (suggested)

| Milestone | Scope | Target |
|-----------|-------|--------|
| M1 — Contacts | §6.1 complete, auth, basic nav | Week 4 |
| M2 — Deals + stages | §6.2, §6.3 complete | Week 8 |
| M3 — Notes | §6.4 complete | Week 10 |
| M4 — Dashboard | §6.5, §6.6, polish | Week 13 |
| M5 — Beta | Private beta with 3–5 design-partner teams | Week 14 |
| GA | Public launch | Week 18 |

## 10. Open questions

1. **Cascading deletes.** When a contact with linked deals is deleted, do we delete the deals, orphan them (with the contact field nulled), or block the delete? Recommendation: block the delete and surface the linked deals so the rep can reassign or delete deliberately.
2. **Reassigning ownership.** When a rep leaves the team, how are their contacts and deals reassigned? Likely needs a manager bulk-reassign tool — deferred past v1 but called out.
3. **Currency.** Deal amount is a single implicit currency in v1 — is that acceptable for the target market, or do we need multi-currency at launch?
4. **Activity log depth.** The deal activity log records stage changes. Should it also record edits to other fields (amount, close date)? Recommendation: yes, but render it as a collapsed secondary section.

## 11. Assumptions

- v1 is English-only.
- Users are on modern evergreen browsers (Chrome, Safari, Firefox, Edge — last two major versions).
- All team members of a given customer share a single tenant; no sub-team partitioning is required in v1.
- Data volumes per customer remain modest (≤ 50 users, ≤ 100k records) for the v1 window.
