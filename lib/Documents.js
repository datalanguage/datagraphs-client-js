const Api = require("./Api");
const checkCredentials = require("./utils/credentials");

/**
 * Documents
 * @constructor
 * @param {Object} configuration
 * @param {string} configuration.projectId Your DataGraphs project id
 * @param {string} configuration.apiKey - Your DataGraphs application API Key
 * @param {string} configuration.clientId - Your DataGraphs application client id
 * @param {string} configuration.clientSecret - Your DataGraphs application client secret
 */
function Documents({ projectId, apiKey, clientId, clientSecret } = {}) {
  const api = new Api({ projectId, apiKey, clientId, clientSecret });

  /**
   * Semantic search over the project's concepts and ingested documents.
   * Requires clientId and clientSecret to be configured.
   * @function search
   * @memberOf Documents#
   * @param {Object} options
   * @param {string} options.query - Natural-language phrase to search for
   * @param {number} [options.contextSize] - Maximum number of documents to return (1-100)
   * @param {string} [options.filter] - NQL filter over the indexed document fields
   * @returns {Document[]} Documents ordered by relevance
   */
  this.search = async ({ query, contextSize, filter }) => {
    checkCredentials({ clientId, clientSecret });
    const res = await api.postJson("_ai/documents/_query", {
      query,
      contextSize,
      filter,
    });
    return res.json();
  };
}

exports = module.exports = Documents;

/**
 * @typedef Document Document
 * @property {string} id - The URN of the matching concept or document
 * @property {number} score - Cosine similarity between the query and the document; higher is more relevant
 * @property {string} document - The indexed text of the concept or document
 */
