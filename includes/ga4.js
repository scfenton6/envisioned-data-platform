// Reading the Analytics export's nested fields.
//
// Every event carries its parameters as an array of key/value pairs, and each
// value sits in one of several typed slots (string_value, int_value,
// double_value). These pull one key out as a column. Use them only on rows of
// the export itself (inside stg_ga4__events), where event_params and
// user_properties are in scope.

function pick(array, key, expr) {
  return `(SELECT ${expr} FROM UNNEST(${array}) WHERE key = '${key}' LIMIT 1)`;
}

const asString =
  "COALESCE(value.string_value, CAST(value.int_value AS STRING), CAST(value.double_value AS STRING))";
const asNumber =
  "COALESCE(value.double_value, CAST(value.int_value AS FLOAT64), SAFE_CAST(value.string_value AS FLOAT64))";

module.exports = {
  /** An event parameter sent as text. */
  str: (key) => pick("event_params", key, "value.string_value"),
  /** An event parameter sent as a whole number. */
  int: (key) => pick("event_params", key, "value.int_value"),
  /** An event parameter as a number, whichever slot it came in. */
  num: (key) => pick("event_params", key, asNumber),
  /**
   * An event parameter as text, whichever slot it came in: for flags and ids
   * that arrive as text from one sender and as numbers from another.
   */
  any: (key) => pick("event_params", key, asString),
  /** A user property as text, as it stood when the event was logged. */
  userStr: (key) => pick("user_properties", key, "value.string_value"),
  /** A user property as a whole number. */
  userInt: (key) => pick("user_properties", key, "value.int_value"),
};
