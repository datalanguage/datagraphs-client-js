/* global describe, it */
jest.mock("node-fetch");
const fetch = require("node-fetch");
const DataGraphs = require("./DataGraphs");
const Documents = require("./Documents");
const ApiError = require("./errors/ApiError");
const ConfigurationError = require("./errors/ConfigurationError");

describe("Documents", () => {
  const projectId = "project1";
  const apiKey = "apiKey1";
  const clientId = "client1";
  const clientSecret = "secret1";
  const accessToken = "token1";
  const tokenUrl = "https://api.datagraphs.io/oauth/token";
  const queryUrl = "https://api.datagraphs.io/project1/_ai/documents/_query?";

  const hits = [
    { id: "urn:project1:article:a1", score: 0.81, document: "A1 is an Article about solar power" },
    { id: "urn:project1:article:a2", score: 0.64, document: "A2 is an Article about wind farms" },
  ];

  const jsonResponse = (json) => ({ ok: true, json: async () => json });

  const errorResponse = (status, statusText, json) => ({
    ok: false,
    status,
    statusText,
    headers: { get: () => "application/json" },
    json: async () => json,
  });

  const respondWith = (queryResponse) =>
    fetch.mockImplementation(async (url) =>
      url === tokenUrl
        ? jsonResponse({ access_token: accessToken })
        : queryResponse
    );

  const queryRequests = () =>
    fetch.mock.calls.filter(([url]) => url !== tokenUrl);

  const originalAccessToken = process.env.DATAGRAPHS_ACCESS_TOKEN;

  beforeEach(() => {
    jest.resetAllMocks();
    delete process.env.DATAGRAPHS_ACCESS_TOKEN;
  });

  afterAll(() => {
    if (originalAccessToken !== undefined)
      process.env.DATAGRAPHS_ACCESS_TOKEN = originalAccessToken;
  });

  const client = () =>
    new DataGraphs({ projectId, apiKey, clientId, clientSecret });

  describe("search", () => {
    it("posts the query as JSON to the project's document query endpoint with api key and bearer token", async () => {
      respondWith(jsonResponse(hits));

      await client().documents.search({
        query: "renewable energy",
        contextSize: 5,
        filter: "type:article",
      });

      expect(queryRequests()).toEqual([
        [
          queryUrl,
          {
            method: "POST",
            headers: {
              "x-api-key": apiKey,
              "content-type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: expect.any(String),
            agent: expect.anything(),
          },
        ],
      ]);
      const [[, { body }]] = queryRequests();
      expect(JSON.parse(body)).toEqual({
        query: "renewable energy",
        contextSize: 5,
        filter: "type:article",
      });
    });

    it("sends only the query when contextSize and filter are omitted", async () => {
      respondWith(jsonResponse(hits));

      await client().documents.search({ query: "renewable energy" });

      const [[, { body }]] = queryRequests();
      expect(JSON.parse(body)).toEqual({ query: "renewable energy" });
    });

    it("returns the parsed array of documents", async () => {
      respondWith(jsonResponse(hits));

      const result = await client().documents.search({ query: "energy" });

      expect(result).toEqual(hits);
    });

    it("rejects with an ApiError carrying the status when the API responds with an error", async () => {
      respondWith(
        errorResponse(403, "Forbidden", { message: "AI chat not enabled" })
      );

      const search = client().documents.search({ query: "energy" });

      await expect(search).rejects.toBeInstanceOf(ApiError);
      await expect(search).rejects.toMatchObject({
        statusCode: 403,
        statusText: "Forbidden",
        error: "AI chat not enabled",
      });
    });

    it.each([
      ["clientId", { clientSecret }],
      ["clientSecret", { clientId }],
    ])(
      "rejects with a ConfigurationError without sending a request when %s is missing",
      async (_, credentials) => {
        respondWith(jsonResponse(hits));
        const documents = new Documents({ projectId, apiKey, ...credentials });

        await expect(
          documents.search({ query: "energy" })
        ).rejects.toBeInstanceOf(ConfigurationError);
        expect(fetch).not.toHaveBeenCalled();
      }
    );
  });
});
