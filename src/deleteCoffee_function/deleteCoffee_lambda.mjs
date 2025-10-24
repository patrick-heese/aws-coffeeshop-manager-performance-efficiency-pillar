import {
  docClient,
  DeleteCommand,
  createResponse
} from '/opt/nodejs/utils.mjs';

const tableName = process.env.TABLE_NAME ?? 'CoffeeShop';

export const deleteCoffee = async (event) => {
  try {
    const coffeeId = event?.pathParameters?.id;
    if (!coffeeId) return createResponse(400, { error: 'Missing path parameter: id' });

    const res = await docClient.send(new DeleteCommand({
      TableName: tableName,
      Key: { coffeeId },
      ConditionExpression: 'attribute_exists(coffeeId)',
      ReturnValues: 'ALL_OLD'
    }));

    return createResponse(200, { message: 'Deleted', old: res.Attributes ?? {} });
  } catch (err) {
    if (err?.name === 'ConditionalCheckFailedException') {
      return createResponse(404, { error: 'Item does not exist' });
    }
    console.error('deleteCoffee error:', err);
    return createResponse(500, { error: 'Internal Server Error' });
  }
};
