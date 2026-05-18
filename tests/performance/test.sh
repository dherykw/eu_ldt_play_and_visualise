if [ -f ./.env ]; then
  source ./.env
else
  echo ".env file not exists!"
  exit 1
fi
npx tsx "$(pwd)/getToken.ts"

timeout=5
counter=0
while [ ! -f accessToken.txt ] && [ $counter -lt $timeout ]; do
  echo "Waiting for accessToken.txt to be created... ($counter/$timeout)"
  sleep 1
  counter=$((counter + 1))
done

if [ ! -f accessToken.txt ]; then
  echo "Error: accessToken.txt was not created within $timeout seconds"
  exit 1
fi

ACCESS_TOKEN=$(cat accessToken.txt)
k6 run --env ACCESS_TOKEN="$ACCESS_TOKEN" k6-test.ts

if [ -f accessToken.txt ]; then
  rm accessToken.txt
  echo "Removed accessToken.txt"
fi
