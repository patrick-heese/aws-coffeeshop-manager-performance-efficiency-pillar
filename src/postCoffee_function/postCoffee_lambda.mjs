import {
  docClient,
  PutCommand,
  createResponse
} from '/opt/nodejs/utils.mjs';

const tableName = process.env.TABLE_NAME ?? 'CoffeeShop';

export const createCoffee = async (event) => {
  try {
    let payload;
    try {
      payload = JSON.parse(event?.body ?? '{}');
    } catch {
      return createResponse(400, { error: 'Invalid JSON body' });
    }

    const { coffeeId, name, price, available } = payload;

    // allow 0/false; only reject undefined
    if (!coffeeId || !name || price === undefined || available === undefined) {
      return createResponse(400, { error: 'Missing required fields: coffeeId, name, price, available' });
    }

    await docClient.send(new PutCommand({
      TableName: tableName,
      Item: { coffeeId, name, price, available },
      ConditionExpression: 'attribute_not_exists(coffeeId)'
    }));

    return createResponse(201, { message: 'Created', coffeeId });
  } catch (err) {
    if (err?.name === 'ConditionalCheckFailedException') {
      return createResponse(409, { error: 'Item already exists' });
    }
    console.error('createCoffee error:', err);
    return createResponse(500, { error: 'Internal Server Error' });
  }
};
