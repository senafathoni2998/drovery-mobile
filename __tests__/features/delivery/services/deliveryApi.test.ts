import * as SecureStore from 'expo-secure-store';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { api } from '@/services/api/apiClient';

jest.mock('@/services/api/apiClient', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockGet = api.get as jest.Mock;
const mockPost = api.post as jest.Mock;
const mockSetItem = SecureStore.setItemAsync as jest.Mock;

beforeEach(() => jest.clearAllMocks());

// ==================== create ====================

describe('deliveryApi.create', () => {
  it('sends the order with its key, and with time for the map and the weather', () => {
    const data = { fromAddress: 'A', toAddress: 'B', receiver: 'Bob', packages: 'Box',
      packageSize: 'Small', packageWeight: 1, packageTypes: [], pickupDate: '2024-01-01', pickupTime: '10:00 AM' };
    mockPost.mockResolvedValue(data);

    deliveryApi.create(data, 'the key');

    expect(mockPost).toHaveBeenCalledWith('/deliveries', data, {
      headers: { 'Idempotency-Key': 'the key' },
      timeout: 15_000,
    });
  });
});

// ==================== list + buildQuery ====================

describe('deliveryApi.list', () => {
  it('calls api.get with /deliveries when no params provided', () => {
    mockGet.mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 });

    deliveryApi.list();

    expect(mockGet).toHaveBeenCalledWith('/deliveries');
  });

  it('builds query string with a single param', () => {
    mockGet.mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 });

    deliveryApi.list({ status: 'current' });

    expect(mockGet).toHaveBeenCalledWith('/deliveries?status=current');
  });

  it('builds query string with multiple params', () => {
    mockGet.mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 });

    deliveryApi.list({ status: 'current', page: 1, limit: 10 });

    const url = mockGet.mock.calls[0][0] as string;
    expect(url).toContain('status=current');
    expect(url).toContain('page=1');
    expect(url).toContain('limit=10');
    expect(url.startsWith('/deliveries?')).toBe(true);
  });

  it('filters out undefined values from query string', () => {
    mockGet.mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 });

    deliveryApi.list({ status: 'current', q: undefined });

    expect(mockGet).toHaveBeenCalledWith('/deliveries?status=current');
  });

  it('filters out empty string values from query string', () => {
    mockGet.mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 });

    deliveryApi.list({ status: 'current', q: '' });

    expect(mockGet).toHaveBeenCalledWith('/deliveries?status=current');
  });

  it('URI-encodes param values with special characters', () => {
    mockGet.mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 });

    deliveryApi.list({ q: 'hello world' });

    expect(mockGet).toHaveBeenCalledWith('/deliveries?q=hello%20world');
  });
});

// ==================== getActive ====================

describe('deliveryApi.getActive', () => {
  it('calls api.get with /deliveries/active', () => {
    mockGet.mockResolvedValue([]);

    deliveryApi.getActive();

    expect(mockGet).toHaveBeenCalledWith('/deliveries/active');
  });
});

// ==================== getRecent ====================

describe('deliveryApi.getRecent', () => {
  it('calls api.get with /deliveries/recent', () => {
    mockGet.mockResolvedValue([]);

    deliveryApi.getRecent();

    expect(mockGet).toHaveBeenCalledWith('/deliveries/recent');
  });
});

// ==================== getById ====================

describe('deliveryApi.getById', () => {
  it('calls api.get with /deliveries/:id', () => {
    mockGet.mockResolvedValue({});

    deliveryApi.getById('uuid-123');

    expect(mockGet).toHaveBeenCalledWith('/deliveries/uuid-123');
  });
});

// ==================== track ====================

describe('deliveryApi.track', () => {
  it('calls api.get with /deliveries/track?trackingId=value', () => {
    mockGet.mockResolvedValue({});

    deliveryApi.track('TRK-001');

    expect(mockGet).toHaveBeenCalledWith('/deliveries/track?trackingId=TRK-001');
  });

  it('URI-encodes special characters in trackingId', () => {
    mockGet.mockResolvedValue({});

    deliveryApi.track('TRK 001');

    expect(mockGet).toHaveBeenCalledWith('/deliveries/track?trackingId=TRK%20001');
  });
});

// ==================== cancel ====================

describe('deliveryApi.cancel', () => {
  it('calls api.post with /deliveries/:id/cancel', () => {
    mockPost.mockResolvedValue({});

    deliveryApi.cancel('uuid-123');

    expect(mockPost).toHaveBeenCalledWith('/deliveries/uuid-123/cancel');
  });
});

// ==================== confirmHandoff ====================

describe('deliveryApi.confirmHandoff', () => {
  it('posts the code like any other request, so that an expired session is renewed first', () => {
    mockPost.mockResolvedValue({});

    deliveryApi.confirmHandoff('uuid-123', '123456');

    expect(mockPost).toHaveBeenCalledWith('/deliveries/uuid-123/confirm-handoff', { code: '123456' });
  });
});

// ==================== the handoff code of a new delivery ====================

describe('the handoff code', () => {
  const created = { id: 'd-2', handoffCode: '482913' };

  const order = () => deliveryApi.create({} as never, 'the key');

  it('is kept on this phone', async () => {
    mockPost.mockResolvedValue(created);

    await expect(order()).resolves.toBe(created);

    expect(mockSetItem).toHaveBeenCalledWith('drovery_handoff_d-2', '482913');
  });

  it('is left as it is when the answer comes without one', async () => {
    // The same order sent again, after the customer asked for a new code.
    mockPost.mockResolvedValue({ id: 'd-2' });

    await order();

    expect(mockSetItem).not.toHaveBeenCalled();
  });

  it('does not fail an order that went through when this phone cannot keep it', async () => {
    mockPost.mockResolvedValue(created);
    mockSetItem.mockRejectedValueOnce(new Error('Keystore is locked'));

    await expect(order()).resolves.toBe(created);
  });

  it('is replaced by a new one, which is kept as well', async () => {
    mockPost.mockResolvedValue({ handoffCode: '730164' });

    await expect(deliveryApi.newHandoffCode('d-2')).resolves.toBe('730164');

    expect(mockPost).toHaveBeenCalledWith('/deliveries/d-2/handoff-code');
    expect(mockSetItem).toHaveBeenCalledWith('drovery_handoff_d-2', '730164');
  });
});
