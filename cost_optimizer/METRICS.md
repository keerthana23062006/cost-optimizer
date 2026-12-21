# Metrics

## North Star

The proposed North Star is the number of completed reports with a share URL per week. It indicates that a visitor finished the core workflow and created something useful to revisit or discuss. It is not currently a measured production metric because the service has not been deployed and analytics are not configured.

## Funnel and quality measures

Track eligible landing-page visits, workload-form starts, completed calculations, report saves, public report views, and qualified follow-up requests. Calculate each conversion rate using a clearly defined cohort and time window; do not mix repeated visits with unique users without stating the distinction. Supporting product measures are manual form completion rate, AI extraction success and correction rate, fallback frequency, and the percentage of users who change inferred fields before calculating. Use aggregate counts rather than recording workload text or personal data in analytics.

For the product itself, monitor calculation error reports, invalid input rejections, provider pricing-data freshness, and the proportion of recommendations that users mark as unsuitable. Break down the results by task type and quality requirement only when sample sizes are large enough to avoid misleading conclusions. A high extraction success rate does not prove that the inferred values are accurate; periodically compare the structured values with user-corrected values, with consent.

## Privacy and instrumentation

Instrumentation is a proposed plan, not implemented telemetry. If analytics are added, use a privacy-conscious provider, disclose the collection, apply a short retention period, and avoid sending email, company name, raw prompt/workload descriptions, API keys, or report contents to public analytics. Keep lead data in the application’s restricted storage. Provide a way to opt out where required.

## Decision thresholds

After at least 1,000 eligible visits, investigate if fewer than 20% of calculation completions create saved reports. After at least 100 high-savings reports, investigate if fewer than 5% result in qualified conversations. These thresholds are hypotheses, not validated benchmarks; report confidence/sample size and interview users before changing direction. Also stop outreach or revise the value proposition if interviews show that users cannot estimate workload inputs or do not trust the assumptions. Do not optimize for daily active users when the workflow is episodic.
