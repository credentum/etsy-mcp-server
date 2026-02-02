import { AxiosInstance } from "axios";
import fs from "fs";
import FormData from "form-data";
import { McpError, ErrorCode } from "@modelcontextprotocol/sdk/types.js";

/**
 * Serialize parameters for Etsy API form-urlencoded requests.
 * Handles arrays as repeated keys: tags[]=a&tags[]=b
 * (querystring.stringify produces tags=a,b which Etsy rejects)
 */
function serializeForEtsy(params: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        parts.push(`${encodeURIComponent(key)}[]=${encodeURIComponent(String(item))}`);
      }
    } else {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }
  return parts.join("&");
}

const WHO_MADE_ENUM = ["i_did", "someone_else", "collective"];
const WHEN_MADE_ENUM = [
  "made_to_order",
  "2020_2025",
  "2010_2019",
  "2006_2009",
  "before_2006",
  "2000_2005",
  "1990s",
  "1980s",
  "1970s",
  "1960s",
  "1950s",
  "1940s",
  "1930s",
  "1920s",
  "1910s",
  "1900s",
  "1800s",
  "1700s",
  "before_1700",
];
const TYPE_ENUM = ["physical", "download", "both"];

export const tools = [
  {
    name: "getListingsByShop",
    description: "Get listings for a given shop",
    inputSchema: {
      type: "object",
      properties: {
        shop_id: { type: "string", description: "The ID of the shop" },
        state: {
          type: "string",
          description: "The state of the listings to retrieve",
          enum: ["active", "inactive", "sold_out", "draft", "expired"],
        },
      },
      required: ["shop_id"],
    },
  },
  {
    name: "getListing",
    description: "Get details for a single listing",
    inputSchema: {
      type: "object",
      properties: {
        listing_id: { type: "string", description: "The ID of the listing" },
      },
      required: ["listing_id"],
    },
  },
  {
    name: "createDraftListing",
    description:
      "Create a new draft listing. For digital products, set type to 'download'. Tags support up to 13 keywords for Etsy search SEO.",
    inputSchema: {
      type: "object",
      properties: {
        shop_id: { type: "string", description: "The ID of the shop" },
        title: {
          type: "string",
          description: "The title of the listing (max 140 characters)",
        },
        description: {
          type: "string",
          description: "The description of the listing",
        },
        price: { type: "number", description: "The price of the listing" },
        quantity: {
          type: "number",
          description: "The quantity (defaults to 1 for digital listings)",
        },
        who_made: {
          type: "string",
          description: "Who made this item",
          enum: WHO_MADE_ENUM,
        },
        when_made: {
          type: "string",
          description: "When was this item made",
          enum: WHEN_MADE_ENUM,
        },
        taxonomy_id: {
          type: "number",
          description: "The taxonomy ID for categorization",
        },
        type: {
          type: "string",
          description:
            "Listing type: 'physical' for shipped items, 'download' for digital products",
          enum: TYPE_ENUM,
        },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Up to 13 keyword tags for search SEO",
        },
        materials: {
          type: "array",
          items: { type: "string" },
          description: "Materials used",
        },
        styles: {
          type: "array",
          items: { type: "string" },
          description: "Up to 2 style tags",
        },
        shop_section_id: {
          type: "number",
          description: "Shop section to place the listing in",
        },
        is_supply: {
          type: "boolean",
          description: "Whether this is a supply/tool (vs finished product)",
        },
        is_customizable: {
          type: "boolean",
          description: "Whether this listing is customizable",
        },
        should_auto_renew: {
          type: "boolean",
          description: "Whether to auto-renew when listing expires",
        },
        is_taxable: {
          type: "boolean",
          description: "Whether this item is taxable",
        },
        shipping_profile_id: {
          type: "number",
          description: "Shipping profile ID (required for physical listings)",
        },
        return_policy_id: {
          type: "number",
          description: "Return policy ID",
        },
      },
      required: [
        "shop_id",
        "title",
        "description",
        "price",
        "who_made",
        "when_made",
        "taxonomy_id",
        "type",
      ],
    },
  },
  {
    name: "updateListing",
    description:
      "Update an existing listing. Can change title, description, price, tags, state (active/inactive/draft), and more.",
    inputSchema: {
      type: "object",
      properties: {
        shop_id: { type: "string", description: "The ID of the shop" },
        listing_id: { type: "string", description: "The ID of the listing" },
        title: { type: "string", description: "New title (max 140 characters)" },
        description: {
          type: "string",
          description: "New description",
        },
        price: { type: "number", description: "New price" },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Up to 13 keyword tags for search SEO",
        },
        state: {
          type: "string",
          description:
            "Listing state. Set to 'active' to publish (requires at least 1 image and, for digital, at least 1 file).",
          enum: ["active", "inactive", "draft"],
        },
        type: {
          type: "string",
          description: "Listing type",
          enum: TYPE_ENUM,
        },
        taxonomy_id: {
          type: "number",
          description: "New taxonomy ID",
        },
        who_made: {
          type: "string",
          enum: WHO_MADE_ENUM,
        },
        when_made: {
          type: "string",
          enum: WHEN_MADE_ENUM,
        },
        materials: {
          type: "array",
          items: { type: "string" },
          description: "Materials used",
        },
        styles: {
          type: "array",
          items: { type: "string" },
          description: "Up to 2 style tags",
        },
        shop_section_id: {
          type: "number",
          description: "Shop section to place the listing in",
        },
        is_supply: {
          type: "boolean",
          description: "Whether this is a supply/tool",
        },
        quantity: {
          type: "number",
          description: "Quantity available",
        },
        should_auto_renew: {
          type: "boolean",
          description: "Whether to auto-renew when listing expires",
        },
        is_taxable: {
          type: "boolean",
          description: "Whether this item is taxable",
        },
        shipping_profile_id: {
          type: "number",
          description: "Shipping profile ID",
        },
        return_policy_id: {
          type: "number",
          description: "Return policy ID",
        },
      },
      required: ["shop_id", "listing_id"],
    },
  },
  {
    name: "deleteListing",
    description: "Delete a listing",
    inputSchema: {
      type: "object",
      properties: {
        shop_id: { type: "string", description: "The ID of the shop" },
        listing_id: { type: "string", description: "The ID of the listing" },
      },
      required: ["shop_id", "listing_id"],
    },
  },
  {
    name: "uploadListingImage",
    description: "Upload an image for a listing",
    inputSchema: {
      type: "object",
      properties: {
        shop_id: { type: "string", description: "The ID of the shop" },
        listing_id: { type: "string", description: "The ID of the listing" },
        image_path: {
          type: "string",
          description:
            "Filesystem path to the image file to upload. The file must exist.",
        },
      },
      required: ["shop_id", "listing_id", "image_path"],
    },
  },
  {
    name: "uploadListingFile",
    description:
      "Upload a digital download file for a listing. Converts physical listings to digital automatically. Supports .zip, .pdf, .xlsx, and other file types.",
    inputSchema: {
      type: "object",
      properties: {
        shop_id: { type: "string", description: "The ID of the shop" },
        listing_id: { type: "string", description: "The ID of the listing" },
        file_path: {
          type: "string",
          description: "Filesystem path to the file to upload (.zip, .pdf, .xlsx, etc.)",
        },
        name: {
          type: "string",
          description: "Display name for the file (optional, defaults to filename)",
        },
      },
      required: ["shop_id", "listing_id", "file_path"],
    },
  },
  {
    name: "getListingImages",
    description: "Get images for a listing",
    inputSchema: {
      type: "object",
      properties: {
        listing_id: { type: "string", description: "The ID of the listing" },
      },
      required: ["listing_id"],
    },
  },
  {
    name: "getListingFiles",
    description: "Get files for a digital listing",
    inputSchema: {
      type: "object",
      properties: {
        listing_id: { type: "string", description: "The ID of the listing" },
      },
      required: ["listing_id"],
    },
  },
  {
    name: "getListingInventory",
    description: "Get inventory details for a listing",
    inputSchema: {
      type: "object",
      properties: {
        listing_id: { type: "string", description: "The ID of the listing" },
      },
      required: ["listing_id"],
    },
  },
  {
    name: "updateListingInventory",
    description: "Update inventory for a listing",
    inputSchema: {
      type: "object",
      properties: {
        listing_id: { type: "string", description: "The ID of the listing" },
        products: { type: "array", description: "Inventory products" },
      },
      required: ["listing_id", "products"],
    },
  },
];

// --- Interfaces ---

interface GetListingsByShopArgs {
  shop_id: string;
  state?: string;
}

interface GetListingArgs {
  listing_id: string;
}

interface CreateDraftListingArgs {
  shop_id: string;
  title: string;
  description: string;
  price: number;
  quantity?: number;
  who_made: string;
  when_made: string;
  taxonomy_id: number;
  type: string;
  tags?: string[];
  materials?: string[];
  styles?: string[];
  shop_section_id?: number;
  is_supply?: boolean;
  is_customizable?: boolean;
  should_auto_renew?: boolean;
  is_taxable?: boolean;
  shipping_profile_id?: number;
  return_policy_id?: number;
  [key: string]: unknown;
}

interface UpdateListingArgs {
  shop_id: string;
  listing_id: string;
  title?: string;
  description?: string;
  price?: number;
  tags?: string[];
  state?: string;
  type?: string;
  taxonomy_id?: number;
  who_made?: string;
  when_made?: string;
  materials?: string[];
  styles?: string[];
  shop_section_id?: number;
  is_supply?: boolean;
  quantity?: number;
  should_auto_renew?: boolean;
  is_taxable?: boolean;
  shipping_profile_id?: number;
  return_policy_id?: number;
  [key: string]: unknown;
}

interface DeleteListingArgs {
  shop_id: string;
  listing_id: string;
}

interface UploadListingImageArgs {
  shop_id: string;
  listing_id: string;
  image_path: string;
}

interface UploadListingFileArgs {
  shop_id: string;
  listing_id: string;
  file_path: string;
  name?: string;
}

interface GetListingImagesArgs {
  listing_id: string;
}

interface GetListingFilesArgs {
  listing_id: string;
}

interface GetListingInventoryArgs {
  listing_id: string;
}

interface UpdateListingInventoryArgs {
  listing_id: string;
  products: unknown[];
}

// --- Handlers ---

export const handlers: Record<string, (args: unknown, axios: AxiosInstance) => Promise<unknown>> = {
  getListingsByShop: async (args, axios) =>
    axios.get(`/application/shops/${(args as GetListingsByShopArgs).shop_id}/listings`, {
      params: { state: (args as GetListingsByShopArgs).state },
    }),

  getListing: async (args, axios) =>
    axios.get(`/application/listings/${(args as GetListingArgs).listing_id}`),

  createDraftListing: async (args, axios) => {
    const { shop_id, ...rest } = args as CreateDraftListingArgs;
    const payload = serializeForEtsy(rest);
    return axios.post(`/application/shops/${shop_id}/listings`, payload, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  },

  updateListing: async (args, axios) => {
    const { shop_id, listing_id, ...rest } = args as UpdateListingArgs;
    const payload = serializeForEtsy(rest);
    return axios.patch(`/application/shops/${shop_id}/listings/${listing_id}`, payload, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  },

  deleteListing: async (args, axios) => {
    const { shop_id, listing_id } = args as DeleteListingArgs;
    return axios.delete(`/application/shops/${shop_id}/listings/${listing_id}`);
  },

  uploadListingImage: async (args, axios) => {
    const { shop_id, listing_id, image_path } = args as UploadListingImageArgs;
    if (!fs.existsSync(image_path)) {
      throw new McpError(ErrorCode.InvalidRequest, `File not found: ${image_path}`);
    }
    const form = new FormData();
    form.append("image", fs.createReadStream(image_path));
    return axios.post(`/application/shops/${shop_id}/listings/${listing_id}/images`, form, {
      headers: form.getHeaders(),
    });
  },

  uploadListingFile: async (args, axios) => {
    const { shop_id, listing_id, file_path, name } = args as UploadListingFileArgs;
    if (!fs.existsSync(file_path)) {
      throw new McpError(ErrorCode.InvalidRequest, `File not found: ${file_path}`);
    }
    const form = new FormData();
    form.append("file", fs.createReadStream(file_path));
    if (name) {
      form.append("name", name);
    }
    return axios.post(`/application/shops/${shop_id}/listings/${listing_id}/files`, form, {
      headers: form.getHeaders(),
    });
  },

  getListingImages: async (args, axios) =>
    axios.get(`/application/listings/${(args as GetListingImagesArgs).listing_id}/images`),

  getListingFiles: async (args, axios) =>
    axios.get(`/application/listings/${(args as GetListingFilesArgs).listing_id}/files`),

  getListingInventory: async (args, axios) =>
    axios.get(`/application/listings/${(args as GetListingInventoryArgs).listing_id}/inventory`),

  updateListingInventory: async (args, axios) => {
    const { listing_id, products } = args as UpdateListingInventoryArgs;
    return axios.put(`/application/listings/${listing_id}/inventory`, {
      products,
    });
  },
};

// Export for testing
export { serializeForEtsy };
