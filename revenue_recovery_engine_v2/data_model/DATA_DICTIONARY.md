# Revenue Retention Engine — Data Model & Data Dictionary

*Mock / synthetic data model for a U.S. OEM dealership service-retention engine. Grounded in the **Service-Retention Segmentation Model** and the **Top 10 U.S. Dealership Service Retention Studies** report.*

**29 tables · 548,436 rows · OEM network of 40 dealers · flagship dealer (ABC Chevrolet) at 18,000 customers in full detail.**

## 1. Design principles (from the source documents)

- **Two-axis tagging.** Every customer gets a **lifecycle stage** *and* a specific **root-cause segment** — kept separate so two customers with the same risk get different, relevant treatments (a price complaint and a scheduling complaint never get the same fix).
- **Who / why / what are separate.** `retention_risk_score` identifies **who** may leave, `root_cause_id` / `reason_code` identify **why**, and `recommended_treatment_id` (with the playbook) determines **what** to do. These live in `customer_retention_score` as distinct columns.
- **Stage → Segment → Root cause → Playbook → Treatment.** Treatments are never selected straight from a stage; the root cause fires one of **8 journey playbooks**.
- **Eligibility & suppression first.** Consent, ownership validity, contact caps and suppression gate every action.
- **Canonical events.** A single event stream (`event`) materializes the 12 canonical events the engine reacts to.
- **Study-grounded economics.** Expected lifetime service value is seeded from the studies (≈ **\$12,398** lifetime service revenue lost when a buyer services elsewhere).

## 2. The 8 model layers → where they live

| Layer (studies model) | Tables that carry it |
|---|---|
| Eligibility | `customer` (consent, suppression, contact cap), `vehicle` (ownership status) |
| Ownership / service lifecycle | `dim_stage`, `vehicle` (delivery, warranty, comp maintenance) |
| Service behavior | `repair_order`, `customer_features` (recency, frequency, monetary, provider) |
| Operational experience | `appointment` (lead time, wait, parts delay), `repair_order.fixed_first_time_flag` |
| Customer perception | `survey_response` (CSI/NPS, fairness), `complaint` |
| Retention risk | `customer_retention_score.retention_risk_score` / `risk_tier` / `churn_probability` |
| Root cause | `dim_root_cause`, `customer_retention_score.root_cause_id` / `reason_code` |
| Treatment | `dim_treatment`, `dim_journey_playbook`, `customer_retention_score.recommended_treatment_id` |

## 3. Architecture & hierarchy

```
OEM (dim_oem)
 └─ Region (dim_region)
     └─ Dealer (dim_dealer)  ──▶ network rollup KPIs (fact_dealer_retention_kpi)
         └─ Customer (customer)                [flagship dealer only, full detail]
             ├─ Vehicle (vehicle) ─ Repair order (repair_order) ─ Appointment (appointment) ─ Survey (survey_response)
             ├─ Complaint (complaint)
             ├─ Communication (communication)
             ├─ Event stream (event)
             ├─ Features (customer_features)          [derived]
             └─ Retention score (customer_retention_score)  [derived: who / why / what]
```

## 4. Entity-relationship diagram

```mermaid
erDiagram
  dim_oem ||--o{ dim_dealer : has
  dim_region ||--o{ dim_dealer : groups
  dim_dealer ||--o{ fact_dealer_retention_kpi : rolls_up
  dim_dealer ||--o{ customer : manages
  customer ||--o{ vehicle : owns
  vehicle ||--o{ repair_order : generates
  repair_order ||--o| appointment : booked_as
  repair_order ||--o{ survey_response : rated_by
  customer ||--o{ complaint : files
  customer ||--o{ communication : receives
  customer ||--o{ event : streams
  customer ||--|| customer_features : has
  customer ||--|| customer_retention_score : scored_as
  dim_stage ||--o{ dim_segment : contains
  dim_root_cause ||--o{ dim_segment : reason_of
  dim_treatment ||--o{ dim_segment : action_of
  dim_journey_playbook ||--o{ dim_segment : playbook_of
  dim_segment ||--o{ customer_retention_score : assigned
  dim_service_category ||--o{ repair_order : categorizes
  dim_powertrain ||--o{ vehicle : type_of
  dim_event_type ||--o{ event : typed
  dim_metric ||--o{ fact_retention_metric : measured_by
  dim_dealer ||--o{ campaign : runs
```

## 5. Table catalog

### Reference / Dimension

| Table | Rows | Grain | Description |
|---|--:|---|---|
| `dim_stage` | 4 | One row per stage (4). | Lifecycle stages (segmentation model, column 1). |
| `dim_root_cause` | 8 | One row per root cause (8). | Root-cause categories (studies model layer "Root cause"). The reason a customer is at risk. |
| `dim_treatment` | 9 | One row per action type (9). | Treatment action types (studies model layer "Treatment"). The next-best action the engine can trigger. |
| `dim_journey_playbook` | 8 | One row per playbook (8). | The 8 service-retention journey playbooks. Fired by root cause, never straight from stage. |
| `dim_segment` | 27 | One row per segment (27). | The ~27 service-retention segments (segmentation model, column 2). Each combines a stage with a specific root-cause reason and its treatment. |
| `dim_service_category` | 12 | One row per category (12). | Service categories used on repair orders. |
| `dim_channel` | 7 | One row per channel (7). | Communication / status-update channels. |
| `dim_event_type` | 12 | One row per event type (12). | Canonical event types (studies model). The event vocabulary of the retention engine. |
| `dim_powertrain` | 4 | One row per powertrain (4). | Vehicle powertrain types. |
| `dim_ownership_status` | 6 | One row per status (6). | Vehicle ownership statuses (eligibility / suppression input). |
| `dim_metric` | 9 | One row per metric (9). | Retention metric definitions (studies model, Metrics section). |
| `dim_study` | 10 | One row per study (10). | Research register — the 10 U.S. dealership service-retention studies that ground this model. |

### OEM Network

| Table | Rows | Grain | Description |
|---|--:|---|---|
| `dim_oem` | 1 | One row (the OEM). | The OEM (brand) at the top of the network hierarchy. |
| `dim_region` | 5 | One row per region (5). | U.S. regions used to roll dealers up to the OEM. |
| `dim_dealer` | 40 | One row per dealer (40). | The OEM dealer network (~40 dealers). The flagship (ABC Chevrolet) carries full customer-grain detail; all others are represented at rollup level. |
| `fact_dealer_retention_kpi` | 40 | One row per dealer per period (40). | Dealer-level retention KPI rollup for the whole network — enables OEM-level analysis without customer-grain detail per dealer. |

### Flagship Dealer — Source / Transactional

| Table | Rows | Grain | Description |
|---|--:|---|---|
| `advisor` | 12 | One row per advisor (12). | Service advisors at the flagship dealer. |
| `customer` | 18,000 | 18,000 customers. | Customer & consent domain (studies model). One record per managed customer. |
| `vehicle` | 19,813 | 19,813 vehicles. | Vehicle & ownership domain. One or more per customer. |
| `repair_order` | 80,471 | ~80,000 repair orders. | Repair-order domain (service history). Includes provider so migration to chains/independents is observable. |
| `appointment` | 71,054 | ~71,000 appointments. | Experience & operations domain — appointment access, wait/completion time, parts delay. |
| `survey_response` | 31,982 | ~32,000 responses. | Customer-perception domain — CSI / NPS and sub-scores per completed service. |
| `complaint` | 2,564 | ~2,600 complaints. | Complaints (customer-perception / safety-suppression input). |
| `communication` | 63,165 | ~63,000 communications. | Campaign / engagement domain — retention outreach touches and delivery/engagement outcomes. |
| `event` | 225,156 | ~225,000 events. | Canonical event stream — the 12 canonical events materialized across all vehicles/ROs/appointments/complaints. The engine reads this stream to detect service events. |

### Derived / Analytics

| Table | Rows | Grain | Description |
|---|--:|---|---|
| `customer_features` | 18,000 | 18,000 customers. | Engineered features per customer that feed the retention model (service behavior + operational experience layers). |
| `customer_retention_score` | 18,000 | 18,000 customers. | The engine output per customer — the core "who / why / what" table that keeps risk, reason, and treatment separate. |
| `campaign` | 8 | 8 campaigns. | Retention campaigns, one per playbook, built from the scored population. |
| `fact_retention_metric` | 9 | One row per metric (9). | Realized retention metrics for the flagship dealer with treated-vs-control lift. |

## 6. Field dictionary

### Reference / Dimension

#### `dim_stage`  ·  4 rows
Lifecycle stages (segmentation model, column 1).

| Field | Type | Description |
|---|---|---|
| `stage_id` | PK string | Stage identifier (ST1–ST4). |
| `stage_name` | string | Early ownership / Active but at risk / Defected or dormant / Service opportunity. |
| `sort_order` | int | Display order of the lifecycle. |
| `description` | string | What the stage represents. |

#### `dim_root_cause`  ·  8 rows
Root-cause categories (studies model layer "Root cause"). The reason a customer is at risk.

| Field | Type | Description |
|---|---|---|
| `root_cause_id` | PK string | Root-cause identifier (RC_*). |
| `category` | string | Price perception / Scheduling / Communication / Convenience / Technical quality / Parts / EV capability / Education. |
| `description` | string | Definition of the root cause. |

#### `dim_treatment`  ·  9 rows
Treatment action types (studies model layer "Treatment"). The next-best action the engine can trigger.

| Field | Type | Description |
|---|---|---|
| `treatment_id` | PK string | Treatment identifier (TR_*). |
| `action_type` | string | Remind / Explain / Schedule / Update / Recover / Provide evidence / Offer convenience / Escalate / Suppress. |
| `default_channel` | string | Default outreach channel for this action. |
| `description` | string | What the treatment does. |

#### `dim_journey_playbook`  ·  8 rows
The 8 service-retention journey playbooks. Fired by root cause, never straight from stage.

| Field | Type | Description |
|---|---|---|
| `playbook_id` | PK string | Playbook identifier (PB1–PB8). |
| `playbook_name` | string | e.g., First-service conversion, Dormant-customer win-back. |
| `trigger_event` | string | Canonical event that typically starts the playbook (→ dim_event_type.event_name). |
| `steps` | string | Ordered journey steps. |

#### `dim_segment`  ·  27 rows
The ~27 service-retention segments (segmentation model, column 2). Each combines a stage with a specific root-cause reason and its treatment.

| Field | Type | Description |
|---|---|---|
| `segment_id` | PK string | Segment identifier (SEG01–SEG27). |
| `stage_id` | FK | FK → dim_stage.stage_id. |
| `segment_name` | string | The segment (e.g., First service overdue, Dormant 6-12 months). |
| `root_cause_id` | FK | FK → dim_root_cause.root_cause_id (the reason). |
| `treatment_id` | FK | FK → dim_treatment.treatment_id (the action type). |
| `playbook_id` | FK | FK → dim_journey_playbook.playbook_id. |
| `example_customer` | string | Illustrative example from the source model. |
| `treatment_detail` | string | The specific next-best action wording. |
| `base_risk` | float | Baseline defection risk (0–1) used to seed the derived score. |

#### `dim_service_category`  ·  12 rows
Service categories used on repair orders.

| Field | Type | Description |
|---|---|---|
| `service_category_id` | PK string | Category identifier (SC01–SC12). |
| `service_category_name` | string | Oil change, Tires, Brakes, Recall, EV service, etc. |
| `avg_parts_usd` | int | Typical parts amount (for generation / benchmarking). |
| `avg_labor_usd` | int | Typical labor amount. |

#### `dim_channel`  ·  7 rows
Communication / status-update channels.

| Field | Type | Description |
|---|---|---|
| `channel_id` | PK string | Channel identifier (CH_*). |
| `channel_name` | string | SMS, Email, Phone, WhatsApp, In-person, Video, App push. |

#### `dim_event_type`  ·  12 rows
Canonical event types (studies model). The event vocabulary of the retention engine.

| Field | Type | Description |
|---|---|---|
| `event_type_id` | PK string | Event type identifier (EV_*). |
| `event_name` | string | vehicle_delivered, first_service_due, service_booked, service_overdue, service_declined, appointment_delayed, parts_delayed, repair_reopened, repair_order_completed, complaint_created, complaint_resolved, ownership_changed. |
| `description` | string | What the event means. |

#### `dim_powertrain`  ·  4 rows
Vehicle powertrain types.

| Field | Type | Description |
|---|---|---|
| `powertrain_id` | PK string | Powertrain identifier (PT_*). |
| `powertrain_name` | string | ICE, Hybrid, Plug-in hybrid, Battery EV. |

#### `dim_ownership_status`  ·  6 rows
Vehicle ownership statuses (eligibility / suppression input).

| Field | Type | Description |
|---|---|---|
| `ownership_status_id` | PK string | Status identifier (OS_*). |
| `ownership_status_name` | string | Active owner, Active lease, Lease ended, Sold/traded, Ownership transferred, Unknown. |

#### `dim_metric`  ·  9 rows
Retention metric definitions (studies model, Metrics section).

| Field | Type | Description |
|---|---|---|
| `metric_id` | PK string | Metric identifier (M01–M09). |
| `metric_name` | string | First-service conversion, Next-service retention, Dormancy rate, etc. |
| `definition` | string | How the metric is defined. |
| `unit` | string | ratio / rate. |

#### `dim_study`  ·  10 rows
Research register — the 10 U.S. dealership service-retention studies that ground this model.

| Field | Type | Description |
|---|---|---|
| `study_id` | PK string | Study identifier (STD01–STD10). |
| `study_name` | string | Study title. |
| `publisher` | string | DriveSure, Ducker Carlisle, Cox Automotive, J.D. Power, Urban Science / Harris Poll. |
| `field_period` | string | Publication / field period and sample size. |
| `primary_focus` | string | What the study primarily measures. |
| `best_use` | string | How this model uses it. |
| `key_findings` | string | Headline findings relevant to retention. |

### OEM Network

#### `dim_oem`  ·  1 rows
The OEM (brand) at the top of the network hierarchy.

| Field | Type | Description |
|---|---|---|
| `oem_id` | PK string | OEM identifier. |
| `oem_name` | string | Brand name (Chevrolet). |
| `parent_group` | string | Parent automotive group. |
| `hq_state` | string | Headquarters state. |
| `brand_tier` | string | Mass market / premium. |

#### `dim_region`  ·  5 rows
U.S. regions used to roll dealers up to the OEM.

| Field | Type | Description |
|---|---|---|
| `region_id` | PK string | Region identifier (RGN_*). |
| `region_name` | string | Northeast, Southeast, Midwest, Southwest, West. |
| `states` | string | Semicolon-separated member states. |

#### `dim_dealer`  ·  40 rows
The OEM dealer network (~40 dealers). The flagship (ABC Chevrolet) carries full customer-grain detail; all others are represented at rollup level.

| Field | Type | Description |
|---|---|---|
| `dealer_id` | PK string | Dealer identifier (D001 = flagship). |
| `dealer_name` | string | Dealer name. |
| `oem_id` | FK | FK → dim_oem.oem_id. |
| `region_id` | FK | FK → dim_region.region_id. |
| `state` | string | Dealer state. |
| `city` | string | Dealer city. |
| `dma` | string | Designated market area. |
| `size_tier` | string | Small / Medium / Large. |
| `customer_count` | int | Managed customers (network averages ~18,000). |
| `service_bays` | int | Service bay capacity. |
| `advisor_count` | int | Service advisors on staff. |
| `mobile_service` | bool | Offers mobile service. |
| `ev_certified` | bool | EV-certified service. |
| `open_year` | int | Year dealership opened. |
| `is_flagship` | bool | True for the fully-detailed flagship dealer. |

#### `fact_dealer_retention_kpi`  ·  40 rows
Dealer-level retention KPI rollup for the whole network — enables OEM-level analysis without customer-grain detail per dealer.

| Field | Type | Description |
|---|---|---|
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `period` | string | Reporting period (2026-Q3). |
| `customer_count` | int | Managed customers. |
| `first_service_conversion` | ratio | Metric M01. |
| `next_service_retention` | ratio | Metric M02. |
| `dormancy_rate` | ratio | Metric M03. |
| `declined_work_recovery` | ratio | Metric M04. |
| `reopened_repair_recovery` | ratio | Metric M05. |
| `provider_migration_rate` | ratio | Metric M06. |
| `winback_rate` | ratio | Metric M07. |
| `incremental_retention` | ratio | Metric M08. |
| `fixed_first_time_rate` | ratio | Fixed-right-first-time performance. |
| `csi` | int | Customer Service Index. |
| `nps` | int | Net Promoter Score. |
| `revenue_at_risk_usd` | int | Lifetime service revenue exposed. |
| `recoverable_revenue_usd` | int | Realistically recoverable revenue. |
| `recovered_revenue_usd` | int | Revenue recovered to date. |
| `campaign_roi` | float | Recovered ÷ campaign cost. |

### Flagship Dealer — Source / Transactional

#### `advisor`  ·  12 rows
Service advisors at the flagship dealer.

| Field | Type | Description |
|---|---|---|
| `advisor_id` | PK string | Advisor identifier. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `advisor_name` | string | Advisor name. |
| `team` | string | Service team. |
| `tenure_years` | int | Years of tenure. |
| `ftf_rate` | ratio | Fixed-first-time rate for this advisor. |

#### `customer`  ·  18,000 rows
Customer & consent domain (studies model). One record per managed customer.

| Field | Type | Description |
|---|---|---|
| `customer_id` | PK string | Customer identifier. |
| `household_id` | string | Household grouping key. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id (flagship). |
| `first_name / last_name` | string | Name. |
| `email / phone` | string | Contact details. |
| `city / state / zip` | string | Address. |
| `preferred_channel` | string | Preferred contact channel (honor for outreach). |
| `preferred_service_location` | string | Preferred service location. |
| `consent_service` | bool | Consent for service communications. |
| `consent_marketing` | bool | Consent for marketing. |
| `contact_cap_per_month` | int | Maximum contacts per month. |
| `suppression_flag` | bool | Whether outreach is currently suppressed. |
| `suppression_reason` | string | Reason (open complaint, opt-out, recent contact, ownership unverified). |
| `created_date` | date | Record creation date. |

#### `vehicle`  ·  19,813 rows
Vehicle & ownership domain. One or more per customer.

| Field | Type | Description |
|---|---|---|
| `vehicle_id` | PK string | Vehicle identifier. |
| `customer_id` | FK | FK → customer.customer_id. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `vin` | string | Vehicle identification number. |
| `make / model / model_year` | string/int | Vehicle make, model, year. |
| `powertrain_id` | FK | FK → dim_powertrain.powertrain_id. |
| `purchase_type` | string | New / Used / Lease. |
| `delivery_date` | date | Delivery date. |
| `vehicle_age_years` | float | Age in years. |
| `mileage` | int | Current mileage. |
| `warranty_status` | string | In warranty / Expiring / Expired. |
| `warranty_end_date` | date | Basic warranty end date. |
| `complimentary_maint_plan` | bool | Has a complimentary maintenance plan. |
| `comp_maint_visits_remaining` | int | Remaining complimentary visits. |
| `expected_maint_interval_days` | int | Expected service interval. |
| `next_expected_service_date` | date | Next expected service date. |
| `ownership_status_id` | FK | FK → dim_ownership_status.ownership_status_id. |
| `is_ev` | bool | Convenience flag for EV powertrains. |

#### `repair_order`  ·  80,471 rows
Repair-order domain (service history). Includes provider so migration to chains/independents is observable.

| Field | Type | Description |
|---|---|---|
| `ro_id` | PK string | Repair-order identifier. |
| `vehicle_id` | FK | FK → vehicle.vehicle_id. |
| `customer_id` | FK | FK → customer.customer_id. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `ro_date` | date | Repair-order date. |
| `service_category_id` | FK | FK → dim_service_category.service_category_id. |
| `provider` | string | Dealer / Quick-lube chain / Tire chain / Independent shop / Mobile competitor (provider-migration signal). |
| `parts_amount_usd / labor_amount_usd / total_spend_usd` | int | Spend breakdown. |
| `advisor_id` | FK | FK → advisor.advisor_id (blank for non-dealer providers). |
| `recall_flag` | bool | Recall work. |
| `recommended_work_flag` | bool | Additional work was recommended. |
| `recommended_work_desc` | string | What was recommended. |
| `declined_work_flag` | bool | Customer declined recommended work. |
| `declined_reason` | string | Reason for declining. |
| `fixed_first_time_flag` | bool | Fixed right the first time. |

#### `appointment`  ·  71,054 rows
Experience & operations domain — appointment access, wait/completion time, parts delay.

| Field | Type | Description |
|---|---|---|
| `appt_id` | PK string | Appointment identifier. |
| `customer_id / vehicle_id / dealer_id` | FK | FKs to customer / vehicle / dealer. |
| `ro_id` | FK | FK → repair_order.ro_id. |
| `requested_date` | date | Date the customer requested. |
| `earliest_offered_date` | date | Earliest slot offered. |
| `appt_date` | date | Actual appointment date. |
| `lead_time_days` | int | Days from request to appointment (delay signal). |
| `wait_time_min` | int | In-service wait time. |
| `completion_time_hours` | float | Time to complete. |
| `status_channel` | string | Channel used for status updates. |
| `parts_delay_flag` | bool | Delayed by parts. |
| `appt_status` | string | Booked / Completed / No-show / Cancelled. |
| `mobile_service_flag` | bool | Fulfilled via mobile service. |

#### `survey_response`  ·  31,982 rows
Customer-perception domain — CSI / NPS and sub-scores per completed service.

| Field | Type | Description |
|---|---|---|
| `survey_id` | PK string | Survey identifier. |
| `customer_id` | FK | FK → customer.customer_id. |
| `ro_id` | FK | FK → repair_order.ro_id. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `survey_date` | date | Survey date. |
| `csi_score` | int | Customer Service Index (0–100). |
| `nps_score` | int | NPS (0–10). |
| `sentiment` | string | Positive / Neutral / Mixed / Negative. |
| `price_fairness_score` | int | Price fairness (1–5). |
| `communication_score` | int | Communication quality (1–5). |
| `convenience_score` | int | Convenience (1–5). |
| `comment_theme` | string | Dominant complaint/feedback theme. |

#### `complaint`  ·  2,564 rows
Complaints (customer-perception / safety-suppression input).

| Field | Type | Description |
|---|---|---|
| `complaint_id` | PK string | Complaint identifier. |
| `customer_id` | FK | FK → customer.customer_id. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `ro_id` | FK | FK → repair_order.ro_id (optional). |
| `created_date / resolved_date` | date | Complaint lifecycle dates. |
| `status` | string | Open / Resolved. |
| `category` | string | Root-cause category (→ dim_root_cause.category). |
| `severity` | string | Low / Medium / High. |
| `description` | string | Complaint description. |
| `resolution` | string | How it was resolved. |

#### `communication`  ·  63,165 rows
Campaign / engagement domain — retention outreach touches and delivery/engagement outcomes.

| Field | Type | Description |
|---|---|---|
| `comm_id` | PK string | Communication identifier. |
| `customer_id` | FK | FK → customer.customer_id. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `sent_date` | date | Send date. |
| `channel` | string | Channel used (or Suppressed). |
| `treatment_id` | FK | FK → dim_treatment.treatment_id. |
| `playbook_id` | FK | FK → dim_journey_playbook.playbook_id. |
| `message_type` | string | Message summary. |
| `delivered_flag / opened_flag / clicked_flag / responded_flag` | bool | Engagement funnel outcomes. |
| `suppression_applied` | bool | Whether suppression blocked the send. |

#### `event`  ·  225,156 rows
Canonical event stream — the 12 canonical events materialized across all vehicles/ROs/appointments/complaints. The engine reads this stream to detect service events.

| Field | Type | Description |
|---|---|---|
| `event_id` | PK string | Event identifier. |
| `customer_id / vehicle_id / dealer_id` | FK | FKs to customer / vehicle / dealer. |
| `event_type_id` | FK | FK → dim_event_type.event_type_id. |
| `event_ts` | timestamp | Event timestamp (ISO 8601). |
| `ro_id` | FK | FK → repair_order.ro_id (when applicable). |
| `appt_id` | FK | FK → appointment.appt_id (when applicable). |
| `attributes` | string | Key=value event attributes. |

### Derived / Analytics

#### `customer_features`  ·  18,000 rows
Engineered features per customer that feed the retention model (service behavior + operational experience layers).

| Field | Type | Description |
|---|---|---|
| `customer_id` | FK | FK → customer.customer_id. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `stage_id / segment_id` | FK | Assigned stage & segment. |
| `recency_days` | int | Days since last dealer repair order. |
| `frequency_12m` | int | Dealer visits in the last 12 months. |
| `monetary_12m_usd` | int | Dealer spend in the last 12 months. |
| `expected_service_gap_days` | int | Recency beyond the expected interval. |
| `declined_work_count` | int | Declined recommendations. |
| `reopened_repair_count` | int | Repairs reopened within 30 days. |
| `parts_delay_count` | int | Parts-delayed visits. |
| `avg_wait_time_min` | int | Average in-service wait. |
| `ftf_rate` | ratio | Fixed-first-time rate. |
| `channel_match_flag` | bool | Outreach matches preferred channel. |
| `price_complaint_flag` | bool | Price-related root cause present. |
| `warranty_days_remaining` | int | Days of basic warranty remaining. |
| `comp_maint_unused_flag` | bool | Complimentary maintenance unused. |
| `ev_flag` | bool | EV owner. |
| `dormancy_flag` | bool | Past the dormancy threshold (>240 days). |

#### `customer_retention_score`  ·  18,000 rows
The engine output per customer — the core "who / why / what" table that keeps risk, reason, and treatment separate.

| Field | Type | Description |
|---|---|---|
| `customer_id` | FK | FK → customer.customer_id. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `score_date` | date | Date scored. |
| `stage_id` | FK | FK → dim_stage.stage_id. |
| `segment_id` | FK | FK → dim_segment.segment_id. |
| `root_cause_id` | FK | FK → dim_root_cause.root_cause_id (the reason — "why"). |
| `reason_code` | string | Human-readable reason category. |
| `recommended_treatment_id` | FK | FK → dim_treatment.treatment_id (the action — "what"). |
| `playbook_id` | FK | FK → dim_journey_playbook.playbook_id. |
| `retention_risk_score` | int | Defection risk 0–100 (the "who"). |
| `risk_tier` | string | High / Medium / Low. |
| `churn_probability` | float | Probability of missing next dealer service / migrating. |
| `reason_features` | string | Top contributing features (explainability). |
| `expected_lifetime_service_value_usd` | int | Expected lifetime service value (grounded in the ~$12,398 study figure). |
| `revenue_at_risk_usd` | int | Lifetime service value exposed. |
| `recovery_probability` | float | Probability of recovery after treatment. |
| `recoverable_revenue_usd` | int | Revenue realistically recoverable. |
| `eligibility_flag` | bool | Passes eligibility (consent, ownership, not suppressed). |
| `suppression_flag` | bool | Outreach suppressed. |
| `model_confidence` | float | Model confidence for this prediction. |

#### `campaign`  ·  8 rows
Retention campaigns, one per playbook, built from the scored population.

| Field | Type | Description |
|---|---|---|
| `campaign_id` | PK string | Campaign identifier. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `campaign_name` | string | Campaign name. |
| `playbook_id` | FK | FK → dim_journey_playbook.playbook_id. |
| `primary_segment_id` | FK | FK → dim_segment.segment_id. |
| `treatment_id` | FK | FK → dim_treatment.treatment_id. |
| `start_date` | date | Launch date. |
| `status` | string | Active / Completed. |
| `target_count` | int | Customers targeted. |
| `offer` | string | Offer / treatment detail. |
| `offer_cost_usd` | int | Estimated offer + campaign cost. |
| `expected_recovery_usd` | int | Expected recoverable revenue. |

#### `fact_retention_metric`  ·  9 rows
Realized retention metrics for the flagship dealer with treated-vs-control lift.

| Field | Type | Description |
|---|---|---|
| `metric_id` | FK | FK → dim_metric.metric_id. |
| `dealer_id` | FK | FK → dim_dealer.dealer_id. |
| `period` | string | Reporting period. |
| `treated_value` | ratio | Value in the treated group. |
| `control_value` | ratio | Value in the control group. |
| `incremental` | ratio | Treated − control (incremental lift). |
| `population` | int | Scored population size. |

## 7. Appendix — Segmentation reference (stage → segment → reason → treatment → playbook)

| Segment | Stage | Root cause | Treatment | Playbook | Base risk |
|---|---|---|---|---|--:|
| First service not booked | Early ownership | Scheduling / access | Remind | First-service conversion | 0.2 |
| First service approaching | Early ownership | Scheduling / access | Remind | First-service conversion | 0.14 |
| First service overdue | Early ownership | Scheduling / access | Escalate | First-service conversion | 0.55 |
| Complimentary maintenance underused | Early ownership | Education / onboarding | Explain | First-service conversion | 0.3 |
| Sales-to-service handoff incomplete | Early ownership | Education / onboarding | Explain | First-service conversion | 0.35 |
| First-time EV onboarding gap | Early ownership | EV capability | Explain | EV service retention | 0.4 |
| Appointment-delay risk | Active but at risk | Scheduling / access | Schedule | Appointment-delay retention | 0.45 |
| Text-preference mismatch | Active but at risk | Communication | Update | Appointment-delay retention | 0.3 |
| Unexpected-cost dissatisfaction | Active but at risk | Price perception | Explain | Missed-maintenance recovery | 0.55 |
| Price-perception risk | Active but at risk | Price perception | Explain | Missed-maintenance recovery | 0.48 |
| Declined-work customer | Active but at risk | Technical quality | Provide evidence | Declined-work recovery | 0.42 |
| Parts-delay frustration | Active but at risk | Parts availability | Update | Appointment-delay retention | 0.4 |
| Repair not fixed first time | Active but at risk | Technical quality | Escalate | First-time-fix recovery | 0.62 |
| Warranty-transition risk | Active but at risk | Price perception | Explain | Warranty-transition retention | 0.44 |
| Missed expected service | Defected or dormant | Scheduling / access | Remind | Missed-maintenance recovery | 0.58 |
| Dormant 6-12 months | Defected or dormant | Convenience | Recover | Dormant-customer win-back | 0.68 |
| Likely quick-lube / tire-chain migrator | Defected or dormant | Convenience | Offer convenience | Dormant-customer win-back | 0.64 |
| Likely independent-shop migrator | Defected or dormant | Price perception | Explain | Dormant-customer win-back | 0.66 |
| Mobile-service competitor user | Defected or dormant | Convenience | Offer convenience | Dormant-customer win-back | 0.6 |
| High-value win-back | Defected or dormant | Convenience | Recover | Dormant-customer win-back | 0.7 |
| Tire retention opportunity | Service opportunity | Convenience | Offer convenience | Missed-maintenance recovery | 0.25 |
| EV dealer-service opportunity | Service opportunity | EV capability | Explain | EV service retention | 0.28 |
| Service-to-sales eligible | Service opportunity | Education / onboarding | Explain | Warranty-transition retention | 0.18 |
| Recall-plus-maintenance opportunity | Service opportunity | Scheduling / access | Schedule | Missed-maintenance recovery | 0.3 |
| Video-inspection receptive | Service opportunity | Technical quality | Provide evidence | Declined-work recovery | 0.22 |
| Mobile-service candidate | Service opportunity | Convenience | Offer convenience | Appointment-delay retention | 0.24 |
| Recommended-work non-converter | Service opportunity | Technical quality | Provide evidence | Declined-work recovery | 0.34 |

## 8. Loading & join keys

- All files are UTF-8 CSV with a header row, under `data_model/csv/{reference,network,flagship,derived}/`.
- Primary keys are the `*_id` columns; foreign keys are named identically to the primary key they reference (e.g., `repair_order.customer_id` → `customer.customer_id`).
- Load order for a relational DB: **reference → network → flagship (customer → vehicle → repair_order → appointment → survey_response / complaint / communication → event) → derived**.
- The `event` table is the canonical event stream and can be replayed to reconstruct state; `customer_retention_score` is a point-in-time snapshot (`score_date`).


## 9. Decisioning-flow mapping (studies model, 10 steps)

| Step | Backed by |
|---|---|
| 1. Verify customer & vehicle | `customer` (consent), `vehicle.ownership_status_id` |
| 2. Detect service event | `event` / `dim_event_type` |
| 3. Apply safety & suppression | `customer.suppression_flag`, `complaint.status = Open` |
| 4. Estimate retention risk | `customer_retention_score.retention_risk_score` |
| 5. Diagnose reason | `customer_retention_score.root_cause_id` / `reason_code` |
| 6. Check operational feasibility | `appointment`, `dim_dealer` (bays, mobile, EV cert) |
| 7. Select next-best treatment | `recommended_treatment_id`, `dim_treatment` |
| 8. Activate journey | `campaign`, `communication`, `dim_journey_playbook` |
| 9. Exit on outcome | `event` (service_booked / repair_order_completed / ownership_changed) |
| 10. Measure incremental retention | `fact_retention_metric`, `fact_dealer_retention_kpi` |


---
*Synthetic data — deterministically generated by `data_model/generate.mjs`. Values are illustrative and internally consistent; they do not represent real customers or a real dealership. Regenerate with `node data_model/generate.mjs`.*