import { AxiosInstance } from "axios";

interface GetShopArgs {
  shop_id: string;
}

interface GetShopSectionArgs {
  shop_id: string;
  shop_section_id: string;
}

interface GetShopReceiptsArgs {
  shop_id: string;
  min_created?: number;
  max_created?: number;
  was_paid?: boolean;
  limit?: number;
  offset?: number;
}

export const tools = [
  {
    name: "getShop",
    description: "Get shop information",
    inputSchema: {
      type: "object",
      properties: {
        shop_id: {
          type: "string",
          description: "The ID of the shop to retrieve",
        },
      },
      required: ["shop_id"],
    },
  },
  {
    name: "getMe",
    description: "Get info about the authenticated user",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "getShopSections",
    description: "Get sections for a shop",
    inputSchema: {
      type: "object",
      properties: {
        shop_id: { type: "string", description: "The ID of the shop" },
      },
      required: ["shop_id"],
    },
  },
  {
    name: "getShopReceipts",
    description:
      "Get shop receipts (orders/sales). Use to check if products have real sales signal.",
    inputSchema: {
      type: "object",
      properties: {
        shop_id: { type: "string", description: "The ID of the shop" },
        min_created: {
          type: "number",
          description: "Minimum creation timestamp (epoch seconds)",
        },
        max_created: {
          type: "number",
          description: "Maximum creation timestamp (epoch seconds)",
        },
        was_paid: {
          type: "boolean",
          description: "Filter by payment status",
        },
        limit: {
          type: "number",
          description: "Number of results to return (default 25, max 100)",
        },
        offset: {
          type: "number",
          description: "Number of results to skip",
        },
      },
      required: ["shop_id"],
    },
  },
];

export const handlers: Record<string, (args: unknown, axios: AxiosInstance) => Promise<unknown>> = {
  getMe: async (_, axios) => axios.get("/application/users/me"),
  getShop: async (args, axios) => axios.get(`/application/shops/${(args as GetShopArgs).shop_id}`),
  getShopSections: async (args, axios) =>
    axios.get(`/application/shops/${(args as GetShopSectionArgs).shop_id}/sections`),

  getShopReceipts: async (args, axios) => {
    const { shop_id, ...params } = args as GetShopReceiptsArgs;
    return axios.get(`/application/shops/${shop_id}/receipts`, { params });
  },
};
