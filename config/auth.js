module.exports = {
  cognito: {
    userPoolId: process.env.COGNITO_USER_POOL_ID,
    clientId: process.env.COGNITO_CLIENT_ID,
  },
  jwt: {
    issuer: `https://cognito-idp.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${process.env.COGNITO_USER_POOL_ID}`,
    algorithms: ['RS256'],
  },
  roles: {
    ADMIN: 'admin',
    MEMBER: 'member',
    GUEST: 'guest',
  },
};
