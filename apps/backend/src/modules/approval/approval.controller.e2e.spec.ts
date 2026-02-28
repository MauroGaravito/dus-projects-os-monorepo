import { ApprovalController } from './approval.controller';

describe('ApprovalController (e2e-min)', () => {
  const service = {
    create: jest.fn(),
    listByProject: jest.fn(),
    request: jest.fn(),
    approve: jest.fn(),
    reject: jest.fn(),
    cancel: jest.fn(),
  };
  const controller = new ApprovalController(service as any);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('Caso 4: spoofing decided_by is ignored, JWT actor is used', async () => {
    service.approve.mockResolvedValue({ approval_id: 'a1', decided_by: 'jwt-admin' });

    const result = await controller.approve(
      'a1',
      { decided_by: 'spoof-user', decision_comment: 'approve' },
      { user: { userId: 'jwt-admin' } },
    );

    expect(service.approve).toHaveBeenCalledWith(
      'a1',
      expect.objectContaining({ decided_by: 'spoof-user' }),
      'jwt-admin',
    );
    expect(result.decided_by).toBe('jwt-admin');
  });
});
