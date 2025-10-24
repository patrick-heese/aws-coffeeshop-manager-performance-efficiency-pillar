import {
  docClient,
  UpdateCommand,
  createResponse
} from '/opt/nodejs/utils.mjs';

const tableName = process.env.TABLE_NAME ?? 'CoffeeShop';

export const updateCoffee = async (event) => {
  try {
    const coffeeId = event?.pathParameters?.id;
    if (!coffeeId) return createResponse(400, { error: 'Missing path parameter: id' });

    let payload;
    try {
      payload = JSON.parse(event?.body ?? '{}');
    } catch {
      return createResponse(400, { error: 'Invalid JSON body' });
    }

    const { name, price, available } = payload;

    // Build a safe UpdateExpression; allow 0 and false
    const sets = [];
    const names = {};
    const values = {};

    if (name !== undefined) {
      names['#n'] = 'name';     // "name" is reserved word
      values[':n'] = name;
      sets.push('#n = :n');
    }
    if (price !== undefined) {
      values[':p'] = price;
      sets.push('price = :p');
    }
    if (available !== undefined) {
      values[':a'] = available;
      sets.push('available = :a');
    }

    if (sets.length === 0) {
      return createResponse(400, { error: 'Nothing to update' });
    }

    const res = await docClient.send(new UpdateCommand({
      TableName: tableName,
      Key: { coffeeId },
      UpdateExpression: `SET ${sets.join(', ')}`,
      ExpressionAttributeNames: Object.keys(names).length ? names : undefined,
      ExpressionAttributeValues: values,
      ConditionExpression: 'attribute_exists(coffeeId)',
      ReturnValues: 'ALL_NEW'
    }));

    return createResponse(200, res.Attributes ?? {});
  } catch (err) {
    if (err?.name === 'ConditionalCheckFailedException') {
      return createResponse(404, { error: 'Item does not exist' });
    }
    console.error('updateCoffee error:', err);
    return createResponse(500, { error: 'Internal Server Error' });
  }
};
