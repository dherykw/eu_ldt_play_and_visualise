import { MOCK_USER } from '../../constants';

describe('User Model', () => {
  it('should match the expected structure', () => {
    expect(MOCK_USER).toHaveProperty('sub');
    expect(MOCK_USER).toHaveProperty('email_verified');
    expect(MOCK_USER).toHaveProperty('name');
    expect(MOCK_USER).toHaveProperty('preferred_username');
    expect(MOCK_USER).toHaveProperty('given_name');
    expect(MOCK_USER).toHaveProperty('family_name');
    expect(MOCK_USER).toHaveProperty('email');
  });
});
