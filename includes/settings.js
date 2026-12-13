// The workflow_settings.yaml vars, shaped for SQL. Vars can only be strings,
// so lists are comma-separated there and turned into SQL lists here.

const vars = dataform.projectConfig.vars;

/** "a,b" -> "'a', 'b'", for an IN (...) list. */
function sqlList(csv) {
  return csv
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => `'${s.replace(/'/g, "\\'")}'`)
    .join(", ");
}

module.exports = {
  ga4Dataset: vars.ga4_dataset,
  metaAdsDataset: vars.meta_ads_dataset,
  churnDays: Number(vars.churn_days),
  storeInstallSources: sqlList(vars.store_install_sources),
  testDeviceModels: sqlList(vars.test_device_models),
};
