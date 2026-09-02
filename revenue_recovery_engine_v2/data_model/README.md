# Revenue Retention Engine — Mock Data Model

Synthetic, deterministically-generated data model for a U.S. OEM dealership **service-retention engine**, grounded in the *Service-Retention Segmentation Model* and the *Top 10 U.S. Dealership Service Retention Studies* report.

**30 tables · ~548K rows · 40-dealer OEM network · flagship dealer (ABC Chevrolet) at 18,000 customers in full detail.**

## What's here

| Path | Contents |
|---|---|
| `csv/reference/` | 12 reference/dimension tables (stages, 27 segments, root causes, treatments, 8 playbooks, service categories, channels, 12 canonical event types, metrics, 10 research studies, powertrains, ownership statuses) |
| `csv/network/` | OEM → region → dealer hierarchy (~40 dealers) + `fact_dealer_retention_kpi` network rollups |
| `csv/flagship/` | Full customer-grain source data for ABC Chevrolet: `customer`, `vehicle`, `repair_order`, `appointment`, `survey_response`, `complaint`, `communication`, `advisor`, and the canonical `event` stream |
| `csv/derived/` | Engine outputs: `customer_features`, `customer_retention_score` (who / why / what), `campaign`, `fact_retention_metric` |
| `csv/_manifest.csv` | Table → row-count index |
| `DATA_DICTIONARY.md` / `.docx` / `.pdf` | Full field-level data dictionary, ERD, layer mapping, and load guide |

## Regenerate

```bash
node data_model/generate.mjs      # regenerate all CSVs
node data_model/build-dict.mjs    # rebuild the data dictionary (MD + DOCX)
```

Generation is deterministic (seeded RNG), so re-running reproduces identical data. Edit the taxonomy in `lib/reference.mjs` or the generation logic in `generate.mjs`.

## Core design

- **Two axes per customer:** a lifecycle **stage** *and* a root-cause **segment** — kept separate.
- **Who / why / what separated:** `retention_risk_score` (who) · `root_cause_id`/`reason_code` (why) · `recommended_treatment_id` + playbook (what).
- **Stage → Segment → Root cause → Playbook → Treatment**, with eligibility/suppression gating every action.
- Economics seeded from the studies (≈ **$12,398** lifetime service value at stake per lost customer).

*Illustrative synthetic data only — not real customers or a real dealership.*
