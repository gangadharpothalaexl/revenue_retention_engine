// ============================================================
// Revenue Retention Engine — Reference / dimension taxonomy
// Grounded in:
//   • Service-Retention Segmentation Model (stages, segments, root cause, treatment)
//   • Top 10 US Dealership Service Retention Studies (layers, playbooks, events, metrics, studies)
// ============================================================

// ---- Lifecycle stages (segmentation model, column 1) ----
export const STAGES = [
  { stage_id: 'ST1', stage_name: 'Early ownership', sort_order: 1, description: 'Newly delivered owners moving toward their first paid service and onboarding.' },
  { stage_id: 'ST2', stage_name: 'Active but at risk', sort_order: 2, description: 'Servicing customers showing an emerging risk signal (delay, price, communication, quality).' },
  { stage_id: 'ST3', stage_name: 'Defected or dormant', sort_order: 3, description: 'Customers who missed expected service or migrated to another provider.' },
  { stage_id: 'ST4', stage_name: 'Service opportunity', sort_order: 4, description: 'Active customers with a specific untapped service or service-to-sales opportunity.' },
]

// ---- Root-cause categories (studies model, layer "Root cause") ----
export const ROOT_CAUSES = [
  { root_cause_id: 'RC_PRICE', category: 'Price perception', description: 'Belief that dealer pricing is higher or unfair; lack of transparency rather than true higher cost.' },
  { root_cause_id: 'RC_SCHED', category: 'Scheduling / access', description: 'Appointment lead time, capacity shortfall, or booking friction.' },
  { root_cause_id: 'RC_COMM', category: 'Communication', description: 'Update channel not matched to preference, or poor communication quality.' },
  { root_cause_id: 'RC_CONV', category: 'Convenience', description: 'Walk-in access, location, completion time, or mobile-service convenience gap.' },
  { root_cause_id: 'RC_QUAL', category: 'Technical quality', description: 'Repair-quality or fixed-right-first-time gap.' },
  { root_cause_id: 'RC_PARTS', category: 'Parts availability', description: 'Backordered or unavailable parts delaying the repair.' },
  { root_cause_id: 'RC_EV', category: 'EV capability', description: 'EV technician trust, charging support, or capability perception.' },
  { root_cause_id: 'RC_EDU', category: 'Education / onboarding', description: 'Delivery education, feature/ownership-cost onboarding, or sales-to-service handoff gap.' },
]

// ---- Treatment action types (studies model, layer "Treatment") ----
export const TREATMENTS = [
  { treatment_id: 'TR_REMIND', action_type: 'Remind', default_channel: 'SMS', description: 'Automated reminder / scheduling nudge.' },
  { treatment_id: 'TR_EXPLAIN', action_type: 'Explain', default_channel: 'Email', description: 'Explain plan value, pricing transparency, or urgency context.' },
  { treatment_id: 'TR_SCHEDULE', action_type: 'Schedule', default_channel: 'SMS', description: 'Offer alternate date / location / mobile-service slot.' },
  { treatment_id: 'TR_UPDATE', action_type: 'Update', default_channel: 'SMS', description: 'Proactive status update (parts, wait time, progress).' },
  { treatment_id: 'TR_RECOVER', action_type: 'Recover', default_channel: 'Phone', description: 'Service-recovery / goodwill / win-back outreach.' },
  { treatment_id: 'TR_EVIDENCE', action_type: 'Provide evidence', default_channel: 'Video', description: 'Photo / video inspection evidence for declined or recommended work.' },
  { treatment_id: 'TR_CONVENIENCE', action_type: 'Offer convenience', default_channel: 'Email', description: 'Convenience or category-specific offer (tires, mobile service).' },
  { treatment_id: 'TR_ESCALATE', action_type: 'Escalate', default_channel: 'Phone', description: 'Escalate to senior technician / service advisor; no re-charge.' },
  { treatment_id: 'TR_SUPPRESS', action_type: 'Suppress', default_channel: 'None', description: 'Suppress outreach (open complaint, opt-out, recent contact, sold vehicle).' },
]

// ---- Journey playbooks (studies model, 8 playbooks) ----
export const PLAYBOOKS = [
  { playbook_id: 'PB1', playbook_name: 'First-service conversion', trigger_event: 'first_service_due', steps: 'delivered > preference capture > first appointment offer > reminder > completed first service > next-maintenance schedule' },
  { playbook_id: 'PB2', playbook_name: 'Missed-maintenance recovery', trigger_event: 'service_overdue', steps: 'expected service date > grace period > ownership verify > barrier diagnosis > scheduling/estimate support > repair order' },
  { playbook_id: 'PB3', playbook_name: 'Appointment-delay retention', trigger_event: 'appointment_delayed', steps: 'long lead time > proactive explanation > alternate date/location/mobile > status updates > satisfaction follow-up' },
  { playbook_id: 'PB4', playbook_name: 'Declined-work recovery', trigger_event: 'service_declined', steps: 'recommendation declined > evidence & explanation > urgency wait > preferred-channel follow-up > appointment or suppression' },
  { playbook_id: 'PB5', playbook_name: 'First-time-fix recovery', trigger_event: 'repair_reopened', steps: 'repair reopened > immediate escalation > parts/technician plan > proactive updates > corrected repair > trust-restoration follow-up' },
  { playbook_id: 'PB6', playbook_name: 'Warranty-transition retention', trigger_event: 'warranty_expiring', steps: 'warranty ending > maintenance history review > transparent post-warranty plan > health check > continued dealer service' },
  { playbook_id: 'PB7', playbook_name: 'EV service retention', trigger_event: 'vehicle_delivered', steps: 'delivery education > charging/feature support > trained service routing > early issue recovery > next service > retention' },
  { playbook_id: 'PB8', playbook_name: 'Dormant-customer win-back', trigger_event: 'service_overdue', steps: 'service lapse > ownership verify > likely root cause > low-pressure value/convenience treatment > booking > re-engaged' },
]

// ---- Segments (segmentation model, column 2) ----
// Each maps to: stage, root cause, treatment action, playbook, and carries example + treatment detail.
export const SEGMENTS = [
  // Early ownership
  ['SEG01', 'ST1', 'First service not booked', 'RC_SCHED', 'TR_REMIND', 'PB1', 'Bought 6 weeks ago, no appointment on file', 'Automated booking reminder with two time-slot options', 0.20],
  ['SEG02', 'ST1', 'First service approaching', 'RC_SCHED', 'TR_REMIND', 'PB1', 'Delivery date puts first service due in 2 weeks', 'Send scheduling nudge 14 days ahead of due date', 0.14],
  ['SEG03', 'ST1', 'First service overdue', 'RC_SCHED', 'TR_ESCALATE', 'PB1', '30+ days past expected first-service date', 'Escalate to phone/SMS outreach with easy rebooking link', 0.55],
  ['SEG04', 'ST1', 'Complimentary maintenance underused', 'RC_EDU', 'TR_EXPLAIN', 'PB1', 'Free maintenance plan active, zero visits used', 'Explain plan value and remaining visits, prompt booking', 0.30],
  ['SEG05', 'ST1', 'Sales-to-service handoff incomplete', 'RC_EDU', 'TR_EXPLAIN', 'PB1', 'No service advisor introduction logged post-delivery', 'Trigger service-team welcome contact within 7 days', 0.35],
  ['SEG06', 'ST1', 'First-time EV onboarding gap', 'RC_EV', 'TR_EXPLAIN', 'PB7', 'New EV owner, no charging/feature education on file', 'Send EV onboarding kit; offer 30-day check-in call', 0.40],
  // Active but at risk
  ['SEG07', 'ST2', 'Appointment-delay risk', 'RC_SCHED', 'TR_SCHEDULE', 'PB3', 'Requested slot is 3+ weeks out', 'Offer alternate date, location, or mobile-service option', 0.45],
  ['SEG08', 'ST2', 'Text-preference mismatch', 'RC_COMM', 'TR_UPDATE', 'PB3', 'Owner prefers SMS, dealership sends only email/calls', "Switch outreach channel to owner's preferred method", 0.30],
  ['SEG09', 'ST2', 'Unexpected-cost dissatisfaction', 'RC_PRICE', 'TR_EXPLAIN', 'PB2', 'Final bill exceeded quoted estimate with no warning', 'Send itemized, pre-approved estimate before next visit', 0.55],
  ['SEG10', 'ST2', 'Price-perception risk', 'RC_PRICE', 'TR_EXPLAIN', 'PB2', "Believes dealer pricing is higher, hasn't compared", 'Show transparent price comparison / price-match messaging', 0.48],
  ['SEG11', 'ST2', 'Declined-work customer', 'RC_QUAL', 'TR_EVIDENCE', 'PB4', 'Declined a recommended repair last visit', 'Follow up with photo/video evidence and urgency context', 0.42],
  ['SEG12', 'ST2', 'Parts-delay frustration', 'RC_PARTS', 'TR_UPDATE', 'PB3', 'Repair held up by backordered part', 'Proactive parts-status updates; expedite where possible', 0.40],
  ['SEG13', 'ST2', 'Repair not fixed first time', 'RC_QUAL', 'TR_ESCALATE', 'PB5', 'Same complaint reopened within 30 days', 'Immediate escalation to senior technician, no re-charge', 0.62],
  ['SEG14', 'ST2', 'Warranty-transition risk', 'RC_PRICE', 'TR_EXPLAIN', 'PB6', 'Factory warranty expiring within 90 days', 'Present transparent post-warranty maintenance plan early', 0.44],
  // Defected or dormant
  ['SEG15', 'ST3', 'Missed expected service', 'RC_SCHED', 'TR_REMIND', 'PB2', 'Expected-service date passed with no visit', 'Send reminder with flexible rebooking within grace period', 0.58],
  ['SEG16', 'ST3', 'Dormant 6-12 months', 'RC_CONV', 'TR_RECOVER', 'PB8', 'No dealer visit in 8 months', 'Low-pressure value/convenience win-back offer', 0.68],
  ['SEG17', 'ST3', 'Likely quick-lube / tire-chain migrator', 'RC_CONV', 'TR_CONVENIENCE', 'PB8', 'Oil-change or tire interval overdue at dealer, vehicle still active', 'Targeted convenience or price offer for that specific service', 0.64],
  ['SEG18', 'ST3', 'Likely independent-shop migrator', 'RC_PRICE', 'TR_EXPLAIN', 'PB8', 'General repair pattern stopped at dealer', 'Highlight dealer expertise for complex/warranty-relevant work', 0.66],
  ['SEG19', 'ST3', 'Mobile-service competitor user', 'RC_CONV', 'TR_CONVENIENCE', 'PB8', 'Vehicle serviced but not at dealer or known chain', "Promote dealer's own mobile-service option if available", 0.60],
  ['SEG20', 'ST3', 'High-value win-back', 'RC_CONV', 'TR_RECOVER', 'PB8', 'Long tenure, high historical spend, recently dormant', 'Priority personal outreach from service advisor', 0.70],
  // Service opportunity
  ['SEG21', 'ST4', 'Tire retention opportunity', 'RC_CONV', 'TR_CONVENIENCE', 'PB2', 'Buys tires elsewhere despite active dealer relationship', 'Category-specific tire promotion and reminder', 0.25],
  ['SEG22', 'ST4', 'EV dealer-service opportunity', 'RC_EV', 'TR_EXPLAIN', 'PB7', 'EV owner, service history split between dealer and others', 'Highlight trained EV technician availability and routing', 0.28],
  ['SEG23', 'ST4', 'Service-to-sales eligible', 'RC_EDU', 'TR_EXPLAIN', 'PB6', 'Repair just completed, vehicle aging or high mileage', 'Service-to-sales handoff only after resolution, not during', 0.18],
  ['SEG24', 'ST4', 'Recall-plus-maintenance opportunity', 'RC_SCHED', 'TR_SCHEDULE', 'PB2', 'Open recall and routine maintenance both due', 'Combine recall and maintenance in a single visit', 0.30],
  ['SEG25', 'ST4', 'Video-inspection receptive', 'RC_QUAL', 'TR_EVIDENCE', 'PB4', 'Responsive to digital multipoint inspection results', 'Offer video multipoint inspection at next visit', 0.22],
  ['SEG26', 'ST4', 'Mobile-service candidate', 'RC_CONV', 'TR_CONVENIENCE', 'PB3', 'Convenience-seeking owner in a mobile-eligible area', 'Offer dealer mobile-service pickup / drop-off', 0.24],
  ['SEG27', 'ST4', 'Recommended-work non-converter', 'RC_QUAL', 'TR_EVIDENCE', 'PB4', 'Declined recommended work after a multipoint inspection', 'Evidence-based follow-up with urgency and financing options', 0.34],
].map((r) => ({
  segment_id: r[0], stage_id: r[1], segment_name: r[2], root_cause_id: r[3],
  treatment_id: r[4], playbook_id: r[5], example_customer: r[6], treatment_detail: r[7], base_risk: r[8],
}))

// ---- Service categories ----
export const SERVICE_CATEGORIES = [
  ['SC01', 'Oil change / routine maintenance', 78, 165],
  ['SC02', 'Tires', 620, 340],
  ['SC03', 'Brakes', 210, 480],
  ['SC04', 'Diagnostics', 140, 190],
  ['SC05', 'Battery / electrical', 180, 420],
  ['SC06', 'HVAC / climate', 160, 520],
  ['SC07', 'Transmission', 380, 1450],
  ['SC08', 'Engine', 420, 1650],
  ['SC09', 'Recall', 0, 0],
  ['SC10', 'EV service (battery / charging)', 220, 640],
  ['SC11', 'Multipoint inspection', 0, 60],
  ['SC12', 'Suspension / steering', 240, 560],
].map((r) => ({ service_category_id: r[0], service_category_name: r[1], avg_parts_usd: r[2], avg_labor_usd: r[3] }))

// ---- Channels ----
export const CHANNELS = [
  { channel_id: 'CH_SMS', channel_name: 'SMS' },
  { channel_id: 'CH_EMAIL', channel_name: 'Email' },
  { channel_id: 'CH_PHONE', channel_name: 'Phone' },
  { channel_id: 'CH_WHATSAPP', channel_name: 'WhatsApp' },
  { channel_id: 'CH_INPERSON', channel_name: 'In-person' },
  { channel_id: 'CH_VIDEO', channel_name: 'Video' },
  { channel_id: 'CH_PUSH', channel_name: 'App push' },
]

// ---- Canonical event types (studies model) ----
export const EVENT_TYPES = [
  ['EV_DELIVERED', 'vehicle_delivered', 'Vehicle delivered to owner.'],
  ['EV_FIRST_DUE', 'first_service_due', 'First expected service becomes due.'],
  ['EV_BOOKED', 'service_booked', 'Service appointment booked.'],
  ['EV_OVERDUE', 'service_overdue', 'Expected service date passed without a visit.'],
  ['EV_DECLINED', 'service_declined', 'Customer declined recommended work.'],
  ['EV_APPT_DELAY', 'appointment_delayed', 'Requested appointment delayed beyond target lead time.'],
  ['EV_PARTS_DELAY', 'parts_delayed', 'Repair delayed by backordered / unavailable parts.'],
  ['EV_REOPENED', 'repair_reopened', 'Same complaint reopened within 30 days (not fixed first time).'],
  ['EV_RO_DONE', 'repair_order_completed', 'Repair order completed.'],
  ['EV_COMPLAINT', 'complaint_created', 'Complaint created.'],
  ['EV_COMPLAINT_RES', 'complaint_resolved', 'Complaint resolved.'],
  ['EV_OWNERSHIP', 'ownership_changed', 'Vehicle ownership changed / sold / transferred.'],
].map((r) => ({ event_type_id: r[0], event_name: r[1], description: r[2] }))

// ---- Powertrains ----
export const POWERTRAINS = [
  { powertrain_id: 'PT_ICE', powertrain_name: 'ICE (gasoline)' },
  { powertrain_id: 'PT_HYB', powertrain_name: 'Hybrid' },
  { powertrain_id: 'PT_PHEV', powertrain_name: 'Plug-in hybrid' },
  { powertrain_id: 'PT_BEV', powertrain_name: 'Battery EV' },
]

// ---- Ownership statuses ----
export const OWNERSHIP_STATUSES = [
  { ownership_status_id: 'OS_ACTIVE', ownership_status_name: 'Active owner' },
  { ownership_status_id: 'OS_LEASE', ownership_status_name: 'Active lease' },
  { ownership_status_id: 'OS_LEASE_END', ownership_status_name: 'Lease ended' },
  { ownership_status_id: 'OS_SOLD', ownership_status_name: 'Sold / traded' },
  { ownership_status_id: 'OS_TRANSFER', ownership_status_name: 'Ownership transferred' },
  { ownership_status_id: 'OS_UNKNOWN', ownership_status_name: 'Unknown / unverified' },
]

// ---- Retention metrics (studies model) ----
export const METRICS = [
  ['M01', 'First-service conversion', 'Delivered vehicles completing first dealer service within the expected interval.', 'ratio'],
  ['M02', 'Next-service retention', 'Customers returning to dealer service for the next expected maintenance event.', 'ratio'],
  ['M03', 'Dormancy rate', 'Owners passing the approved service-lapse threshold without a dealer repair order.', 'ratio'],
  ['M04', 'Declined-work recovery', 'Declined recommendations later completed at the dealership.', 'ratio'],
  ['M05', 'Reopened-repair recovery', 'Customers retained after a repair was not fixed the first time.', 'ratio'],
  ['M06', 'Provider migration', 'Verified movement to quick lube, tire chain, independent or another dealership.', 'ratio'],
  ['M07', 'Win-back', 'Dormant or defected customers completing a dealership repair order after treatment.', 'ratio'],
  ['M08', 'Incremental retention', 'Difference in service retention between treated and control groups.', 'ratio'],
  ['M09', 'Customer protection', 'Opt-outs, complaints, excessive contact and outreach during unresolved cases.', 'rate'],
].map((r) => ({ metric_id: r[0], metric_name: r[1], definition: r[2], unit: r[3] }))

// ---- Research studies (studies report, portfolio at a glance) ----
export const STUDIES = [
  ['STD01', '2026 Dealership Service Retention Report', 'DriveSure', '2026 (2025 survey, 1,277 owners)', 'Dealer service loyalty', 'Root-cause retention design', 'Price grew more influential; texting rising; mobile service & video inspection low awareness; ~half plan to buy next vehicle where they service.'],
  ['STD02', 'Consumer Sentiment Survey: Changing Auto Service Dynamics Benchmark', 'Ducker Carlisle', '2026', 'Dealer vs chain shift', 'Channel-defense strategy', 'Dealer service retention 39%→36%; 22-pt channel-share swing to chains; dealers lead on first-time-fix but market unaware.'],
  ['STD03', '2025 Automotive Service Industry Study', 'Cox Automotive', 'Nov 2025 (1,974 owners)', 'Industry service share', 'Retention segmentation', 'Dealer share of visits 33%→29%; biggest decline in vehicles <5yrs; 55% want price comparison on dealer site/app.'],
  ['STD04', '2025 U.S. Customer Service Index Study', 'J.D. Power', 'Mar 2025', 'Dealer service experience', 'Operational recovery', '12% of repairs not fixed first time; only 50% of those returned; BEV satisfaction well below ICE.'],
  ['STD05', '2025 U.S. Aftermarket Service Index Study', 'J.D. Power', 'Apr 2025', 'Aftermarket competition', 'Competitive benchmarking', '56% prefer text updates; preferred-channel customers more satisfied; dealers retain trust for complex repairs.'],
  ['STD06', '2026 Fixed Operations and Ownership Study', 'Cox Automotive', '2026', 'Fixed-ops economics', 'Lifetime-value planning', '~$12,398 lifetime service revenue lost when buyer services elsewhere; 67% of EV owners service at dealer.'],
  ['STD07', '2026 U.S. Electric Vehicle Experience Ownership Study', 'J.D. Power', 'Feb 2026', 'Latest EV ownership', 'EV service retention', 'BEV satisfaction highest since 2021; 96% would consider another BEV; charging satisfaction improving.'],
  ['STD08', '2025 U.S. Electric Vehicle Experience Ownership Study', 'J.D. Power', 'Feb 2025', 'EV onboarding', 'First-time EV support', '69% first-time BEV buyers got some education; 46% feature education; only 12% total-cost-of-ownership education.'],
  ['STD09', '2025 U.S. Sales Satisfaction Index Study', 'J.D. Power', 'Nov 2025', 'Sales-to-service handoff', 'First-service conversion', '22% wanted later feature follow-up; 53% of those did not receive it; transparency drives satisfaction.'],
  ['STD10', '2026 Urban Science Harris Poll Report', 'Urban Science & The Harris Poll', '2026 (3,012 buyers, 252 dealers)', 'Service network & MPI', 'Local service & declined-work strategy', '45% less willing to travel far for service than for purchase; examines why buyers decline recommended work.'],
].map((r) => ({ study_id: r[0], study_name: r[1], publisher: r[2], field_period: r[3], primary_focus: r[4], best_use: r[5], key_findings: r[6] }))

// stage → default distribution weight of the 18,000 flagship base
export const STAGE_MIX = { ST1: 0.20, ST2: 0.38, ST3: 0.27, ST4: 0.15 }
