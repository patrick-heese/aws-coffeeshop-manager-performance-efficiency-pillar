import {
  docClient,
  GetCommand,
  ScanCommand,
  createResponse
} from '/opt/nodejs/utils.mjs';

const tableName = process.env.TABLE_NAME ?? 'CoffeeShop';

export const getCoffee = async (event) => {
  try {
    const id = event?.pathParameters?.id;

    if (id) {
      const res = await docClient.send(new GetCommand({
        TableName: tableName,
        Key: { coffeeId: id }
      }));
      // DynamoDB-style shape
      return createResponse(200, { Item: res.Item ?? null });
    }

    const res = await docClient.send(new ScanCommand({ TableName: tableName }));
    // DynamoDB-style shape
    return createResponse(200, { Items: res.Items ?? [], Count: res.Count ?? 0 });
  } catch (err) {
    console.error('getCoffee error:', err);
    return createResponse(500, { error: 'Internal Server Error' });
  }
};
