// Meta Ads, loaded once a day by the BigQuery Data Transfer Service (Facebook
// Ads connector) through a system user that can read the ad account. Tables
// are partitioned by load date (_PARTITIONTIME), not by the ad date, so one
// ad date can be loaded more than once: staging keeps the latest load.

declare({
  schema: settings.metaAdsDataset,
  name: "AdInsights",
  description:
    "Meta delivery per ad, day and region: spend, impressions, reach, clicks. Spend is in the ad account's currency.",
});
