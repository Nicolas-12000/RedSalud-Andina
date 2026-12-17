export const config = {
  cognitoUserPoolId:
    process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID ?? "us-east-1_lVyNGD1mA",
  cognitoClientId:
    process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID ?? "13oi93hevp6skgvbtetke21fdg",
} as const;
