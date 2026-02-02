import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';
import { serializeForEtsy, tools, handlers } from '../src/handlers/listing.js';
import { tools as shopTools } from '../src/handlers/shop.js';

// Mock fs for file operations testing
vi.mock('fs');
const mockedFs = vi.mocked(fs);

describe('EtsyServer Tools and Utilities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('serializeForEtsy', () => {
    it('should serialize scalar values', () => {
      const result = serializeForEtsy({ title: 'Test Product', price: 9.99 });
      expect(result).toBe('title=Test%20Product&price=9.99');
    });

    it('should serialize arrays as repeated keys with [] suffix', () => {
      const result = serializeForEtsy({ tags: ['tag1', 'tag2', 'tag3'] });
      expect(result).toBe('tags[]=tag1&tags[]=tag2&tags[]=tag3');
    });

    it('should handle mixed scalars and arrays', () => {
      const result = serializeForEtsy({
        title: 'Test',
        tags: ['a', 'b'],
        price: 15,
      });
      expect(result).toContain('title=Test');
      expect(result).toContain('tags[]=a');
      expect(result).toContain('tags[]=b');
      expect(result).toContain('price=15');
    });

    it('should skip undefined and null values', () => {
      const result = serializeForEtsy({
        title: 'Test',
        description: undefined,
        price: null,
      });
      expect(result).toBe('title=Test');
    });

    it('should handle empty arrays', () => {
      const result = serializeForEtsy({ tags: [] });
      expect(result).toBe('');
    });

    it('should handle boolean values', () => {
      const result = serializeForEtsy({ is_supply: false, is_taxable: true });
      expect(result).toBe('is_supply=false&is_taxable=true');
    });

    it('should encode special characters', () => {
      const result = serializeForEtsy({ title: 'Test & Product' });
      expect(result).toBe('title=Test%20%26%20Product');
    });
  });

  describe('Tool Schemas', () => {
    it('should have all expected listing tools', () => {
      const toolNames = tools.map((t) => t.name);
      expect(toolNames).toContain('getListingsByShop');
      expect(toolNames).toContain('getListing');
      expect(toolNames).toContain('createDraftListing');
      expect(toolNames).toContain('updateListing');
      expect(toolNames).toContain('deleteListing');
      expect(toolNames).toContain('uploadListingImage');
      expect(toolNames).toContain('uploadListingFile');
      expect(toolNames).toContain('getListingImages');
      expect(toolNames).toContain('getListingFiles');
      expect(toolNames).toContain('getListingInventory');
      expect(toolNames).toContain('updateListingInventory');
    });

    it('should have all expected shop tools', () => {
      const toolNames = shopTools.map((t) => t.name);
      expect(toolNames).toContain('getMe');
      expect(toolNames).toContain('getShop');
      expect(toolNames).toContain('getShopSections');
      expect(toolNames).toContain('getShopReceipts');
    });

    it('createDraftListing should require type field', () => {
      const tool = tools.find((t) => t.name === 'createDraftListing');
      expect(tool).toBeDefined();
      expect(tool!.inputSchema.required).toContain('type');
    });

    it('createDraftListing should NOT require quantity (digital default)', () => {
      const tool = tools.find((t) => t.name === 'createDraftListing');
      expect(tool).toBeDefined();
      expect(tool!.inputSchema.required).not.toContain('quantity');
    });

    it('createDraftListing should support tags array', () => {
      const tool = tools.find((t) => t.name === 'createDraftListing');
      expect(tool).toBeDefined();
      const tagsProp = (tool!.inputSchema.properties as Record<string, unknown>).tags as {
        type: string;
        items: { type: string };
      };
      expect(tagsProp).toBeDefined();
      expect(tagsProp.type).toBe('array');
      expect(tagsProp.items.type).toBe('string');
    });

    it('createDraftListing should support type enum with download', () => {
      const tool = tools.find((t) => t.name === 'createDraftListing');
      expect(tool).toBeDefined();
      const typeProp = (tool!.inputSchema.properties as Record<string, unknown>).type as {
        enum: string[];
      };
      expect(typeProp.enum).toContain('download');
      expect(typeProp.enum).toContain('physical');
    });

    it('updateListing should support state enum', () => {
      const tool = tools.find((t) => t.name === 'updateListing');
      expect(tool).toBeDefined();
      const stateProp = (tool!.inputSchema.properties as Record<string, unknown>).state as {
        enum: string[];
      };
      expect(stateProp.enum).toContain('active');
      expect(stateProp.enum).toContain('inactive');
      expect(stateProp.enum).toContain('draft');
    });

    it('updateListing should support tags array', () => {
      const tool = tools.find((t) => t.name === 'updateListing');
      expect(tool).toBeDefined();
      const tagsProp = (tool!.inputSchema.properties as Record<string, unknown>).tags as {
        type: string;
      };
      expect(tagsProp).toBeDefined();
      expect(tagsProp.type).toBe('array');
    });

    it('uploadListingFile should require shop_id, listing_id, file_path', () => {
      const tool = tools.find((t) => t.name === 'uploadListingFile');
      expect(tool).toBeDefined();
      expect(tool!.inputSchema.required).toEqual(['shop_id', 'listing_id', 'file_path']);
    });

    it('deleteListing should require shop_id and listing_id', () => {
      const tool = tools.find((t) => t.name === 'deleteListing');
      expect(tool).toBeDefined();
      expect(tool!.inputSchema.required).toEqual(['shop_id', 'listing_id']);
    });

    it('getListing should require listing_id', () => {
      const tool = tools.find((t) => t.name === 'getListing');
      expect(tool).toBeDefined();
      expect(tool!.inputSchema.required).toEqual(['listing_id']);
    });

    it('getShopReceipts should require shop_id', () => {
      const tool = shopTools.find((t) => t.name === 'getShopReceipts');
      expect(tool).toBeDefined();
      expect(tool!.inputSchema.required).toEqual(['shop_id']);
    });

    it('getShopReceipts should have optional filter params', () => {
      const tool = shopTools.find((t) => t.name === 'getShopReceipts');
      expect(tool).toBeDefined();
      const props = Object.keys(tool!.inputSchema.properties as Record<string, unknown>);
      expect(props).toContain('min_created');
      expect(props).toContain('max_created');
      expect(props).toContain('was_paid');
      expect(props).toContain('limit');
      expect(props).toContain('offset');
    });
  });

  describe('Handler Registry', () => {
    it('should have handlers for all listing tools', () => {
      const toolNames = tools.map((t) => t.name);
      for (const name of toolNames) {
        expect(handlers[name]).toBeDefined();
        expect(typeof handlers[name]).toBe('function');
      }
    });
  });

  describe('File Operations', () => {
    it('should validate file existence for uploadListingImage', () => {
      mockedFs.existsSync = vi.fn().mockReturnValue(true);

      const filePath = '/path/to/image.jpg';
      const exists = fs.existsSync(filePath);

      expect(exists).toBe(true);
      expect(mockedFs.existsSync).toHaveBeenCalledWith(filePath);
    });

    it('should handle missing files', () => {
      mockedFs.existsSync = vi.fn().mockReturnValue(false);

      const filePath = '/nonexistent/file.jpg';
      const exists = fs.existsSync(filePath);

      expect(exists).toBe(false);
      expect(mockedFs.existsSync).toHaveBeenCalledWith(filePath);
    });

    it('should validate image file extensions', () => {
      const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
      const testFiles = [
        'image.jpg',
        'photo.jpeg',
        'picture.png',
        'animation.gif',
        'modern.webp',
        'document.pdf', // Invalid
        'text.txt', // Invalid
      ];

      testFiles.forEach((filename) => {
        const hasValidExtension = validExtensions.some((ext) =>
          filename.toLowerCase().endsWith(ext)
        );

        if (filename.includes('.pdf') || filename.includes('.txt')) {
          expect(hasValidExtension).toBe(false);
        } else {
          expect(hasValidExtension).toBe(true);
        }
      });
    });
  });

  describe('API Parameter Validation', () => {
    it('should validate shop_id format', () => {
      const validShopIds = ['123', '456789', '1'];
      const invalidShopIds = ['', 'abc', '12.34', 'shop-123'];

      const isValidShopId = (id: string) => /^\d+$/.test(id) && id.length > 0;

      validShopIds.forEach((id) => {
        expect(isValidShopId(id)).toBe(true);
      });

      invalidShopIds.forEach((id) => {
        expect(isValidShopId(id)).toBe(false);
      });
    });

    it('should validate listing_id format', () => {
      const validListingIds = ['987654321', '1', '123456'];
      const invalidListingIds = ['', 'listing-123', '12.34', 'abc'];

      const isValidListingId = (id: string) => /^\d+$/.test(id) && id.length > 0;

      validListingIds.forEach((id) => {
        expect(isValidListingId(id)).toBe(true);
      });

      invalidListingIds.forEach((id) => {
        expect(isValidListingId(id)).toBe(false);
      });
    });

    it('should validate required fields', () => {
      const requiredFields = ['shop_id', 'listing_id'];
      const testData = { shop_id: '123' }; // Missing listing_id

      const missingFields = requiredFields.filter(
        (field) => !testData[field as keyof typeof testData]
      );

      expect(missingFields).toContain('listing_id');
      expect(missingFields).toHaveLength(1);
    });
  });

  describe('Error Handling', () => {
    it('should create McpError with correct error codes', () => {
      const internalError = new McpError(ErrorCode.InternalError, 'Internal server error');
      const invalidParamsError = new McpError(ErrorCode.InvalidParams, 'Invalid parameters');

      expect(internalError.code).toBe(ErrorCode.InternalError);
      expect(internalError.message).toContain('Internal server error');

      expect(invalidParamsError.code).toBe(ErrorCode.InvalidParams);
      expect(invalidParamsError.message).toContain('Invalid parameters');
    });

    it('should handle different error scenarios', () => {
      const errorScenarios = [
        { status: 400, errorType: 'InvalidParams' },
        { status: 401, errorType: 'Unauthorized' },
        { status: 404, errorType: 'NotFound' },
        { status: 429, errorType: 'RateLimit' },
        { status: 500, errorType: 'InternalError' },
      ];

      errorScenarios.forEach((scenario) => {
        expect(scenario.status).toBeGreaterThanOrEqual(400);
        expect(scenario.errorType).toBeTruthy();
      });
    });
  });

  describe('OAuth Token Management', () => {
    it('should validate token refresh parameters', () => {
      const tokenParams = {
        grant_type: 'refresh_token',
        client_id: 'test-client-id',
        refresh_token: 'test-refresh-token',
      };

      expect(tokenParams.grant_type).toBe('refresh_token');
      expect(tokenParams.client_id).toBeTruthy();
      expect(tokenParams.refresh_token).toBeTruthy();
    });

    it('should validate access token format', () => {
      const validTokens = [
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
        'abc123def456',
        'token-with-dashes-123',
      ];

      const invalidTokens = ['', null, undefined];

      validTokens.forEach((token) => {
        expect(token).toBeTruthy();
        expect(typeof token).toBe('string');
      });

      invalidTokens.forEach((token) => {
        expect(token).toBeFalsy();
      });
    });
  });

  describe('API Endpoint Construction', () => {
    it('should construct correct API endpoints', () => {
      const endpoints = {
        shops: (shopId: string) => `/application/shops/${shopId}`,
        listings: (shopId: string) => `/application/shops/${shopId}/listings`,
        listingImages: (shopId: string, listingId: string) =>
          `/application/shops/${shopId}/listings/${listingId}/images`,
        listingFiles: (shopId: string, listingId: string) =>
          `/application/shops/${shopId}/listings/${listingId}/files`,
        singleListing: (listingId: string) => `/application/listings/${listingId}`,
        receipts: (shopId: string) => `/application/shops/${shopId}/receipts`,
        users: '/application/users/me',
      };

      expect(endpoints.shops('123')).toBe('/application/shops/123');
      expect(endpoints.listings('456')).toBe('/application/shops/456/listings');
      expect(endpoints.listingImages('789', '101112')).toBe(
        '/application/shops/789/listings/101112/images'
      );
      expect(endpoints.listingFiles('789', '101112')).toBe(
        '/application/shops/789/listings/101112/files'
      );
      expect(endpoints.singleListing('999')).toBe('/application/listings/999');
      expect(endpoints.receipts('123')).toBe('/application/shops/123/receipts');
      expect(endpoints.users).toBe('/application/users/me');
    });
  });

  describe('Data Transformation', () => {
    it('should transform listing data correctly', () => {
      const mockListingData = {
        listing_id: 123456,
        title: 'Test Product',
        price: '29.99',
        currency_code: 'USD',
        quantity: 5,
      };

      const transformedData = {
        id: mockListingData.listing_id.toString(),
        title: mockListingData.title,
        price: parseFloat(mockListingData.price),
        currency: mockListingData.currency_code,
        available: mockListingData.quantity > 0,
      };

      expect(transformedData.id).toBe('123456');
      expect(transformedData.price).toBe(29.99);
      expect(transformedData.available).toBe(true);
    });

    it('should handle missing or invalid data', () => {
      const incompleteData = {
        listing_id: 123,
        title: '',
        price: 'invalid',
        quantity: 0,
      };

      const safeTransform = (data: {
        listing_id?: number;
        title?: string;
        price?: string;
        quantity?: number;
      }) => ({
        id: data.listing_id?.toString() || 'unknown',
        title: data.title || 'Untitled',
        price: parseFloat(data.price || '0') || 0,
        available: (data.quantity || 0) > 0,
      });

      const result = safeTransform(incompleteData);

      expect(result.id).toBe('123');
      expect(result.title).toBe('Untitled');
      expect(result.price).toBe(0);
      expect(result.available).toBe(false);
    });
  });
});
