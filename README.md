# CoffeeShop Manager - Efficient Application Deployment on AWS (Performance Efficiency Pillar)  
A **serverless, performance-focused** inventory backend for a coffee shop. The application uses **AWS Amplify** for managed hosting + CI/CD from GitHub, **API Gateway (HTTP API)** as a low-latency front door, **AWS Lambda (ARM64)** for elastic compute, and **Amazon DynamoDB (On-Demand)** for single-digit millisecond persistence. The frontend (React) calls CRUD APIs to manage items.  

## Architecture Overview  
![Architecture Diagram](assets/architecture-diagram.png)  
*Figure 1: CoffeeShop Manager - Performance Efficiency Focused Architecture*  

### Legend (callouts)  
1. **Amplify CI/CD + Managed Hosting** - Zero servers to scale; each commit builds & deploys atomically from GitHub. Fast rollbacks and branch previews speed up **iterative performance tuning** (measure → edit → redeploy).  
2. **HTTP API ($default) for lower latency** - Lighter data path than REST API, simple routing (no stage path), and precise CORS for fewer failed preflights.  
3. **Lambda on ARM64, right-sized (+ Layers)** - More CPU per MB → lower duration; **reuse SDK clients** by creating them outside the handler; keep packages small and functions single-purpose (CRUD). **Lambda Layers** share common dependencies/utilities across functions to shrink per-function bundles and simplify updates.  
4. **DynamoDB On-Demand** - Millisecond reads/writes with no capacity planning; use **conditional writes** (`attribute_not_exists`, `attribute_exists`) to enforce rules in a single write and avoid extra read round trips.  
 
> **Solid** arrows = data path (API Gateway ↔ Lambda).  

## Skills Applied  
- Designing **serverless, efficient** systems (right service selection + elasticity).  
- Building a **low-latency** API with HTTP API + Lambda (ARM64) and DynamoDB access patterns (Get/Put/Update/Delete).  
- Applying **least-privilege IAM** for Lambda → DynamoDB.  
- Using **Amplify CI/CD** to ship small, frequent improvements safely.  
- Implementing **CORS** precisely for the Amplify domain and the local development environment.  
- Managing **environment configuration**: `VITE_API_URL` (frontend) and `TABLE_NAME` (backend) for portable, multi-environment deployments.  
- Verifying performance with **CloudWatch Logs/Metrics** (duration, init duration, latency, error rate) and targeted smoke tests.  

## Features (performance-focused)  
- **Amplify CI/CD & hosting:** Commit-to-deploy pipeline from GitHub with atomic releases and instant rollbacks.  
- **Low-latency HTTP API ($default):** Lean routing (no stage path) and precise CORS to reduce preflight failures.  
- **CRUD endpoints:** `/coffee` and `/coffee/{id}` using primary-key operations (Get/Put/Update/Delete) for fast, predictable access.  
- **Lambda (Node.js on ARM64):** Small bundles + SDK client reuse across invocations; **memory-to-CPU scaling** available later if p95 needs improvement.  
- **Lambda Layers:** Share common dependencies/utilities to shrink per-function bundles and simplify updates.  
- **DynamoDB On-Demand:** Millisecond reads/writes with no capacity planning; conditional writes (`attribute_not_exists` / `attribute_exists`) avoid extra read-before-write calls.  

## Tech Stack  
- **Languages:** JavaScript (React + Node.js 22)  
- **AWS Services:** Amplify, API Gateway (HTTP API), Lambda (ARM64), DynamoDB (On-Demand), CloudWatch, IAM  
- **IaC Tool:** SAM  
- **Other Tools:** AWS CLI, GitHub  

> **Note:** Many commands are identical across shells; the main differences are line continuation (PowerShell: `` ` `` • Bash: `\` • cmd.exe: `^`), environment variables (PowerShell: `$env:NAME=...` • Bash: `NAME=...` • cmd.exe: `set NAME=...`), and path separators.  

> Node.js 22.x or later with npm is required to deploy the application.  

### SAM  
1. Clone this repository.  

2. Navigate to the `CoffeeShopManager` folder, create a new repository in GitHub, and push the code using Git:  
    ```powershell
	cd CoffeeShopManager
	git init
	git add .
	git commit -m "Initial commit"
	git remote add origin git@github.com:<your-username>/coffeeshopmanager.git
	git branch -M main
	git push -u origin main
	```
 
3. Navigate to the `src/layer/nodejs/` folder and install dependencies:  
    ```powershell
	cd ../src/layer/nodejs/
	npm ci --omit=dev
	```

4. Navigate to the `cloudformation` folder, build, and deploy:  
    ```powershell
	cd ../../../cloudformation
	sam build
	sam deploy --guided --capabilities CAPABILITY_NAMED_IAM --tags Project=aws-coffeeshop-manager-performance-efficiency-pillar
	```
   
5. Deploy the CoffeeShop Manager application to Amplify.  
    - In the AWS Management Console, go to the Amplify console and click **Deploy an app**.  
	- Select GitHub for **Deploy your app** and authenticate when prompted. Select the newly created GitHub repository and branch.  
	- Under **Advanced settings**, select **Add new** under **Environment variables**, and add the following:  
        - Key: `VITE_API_URL`  
		- Value: `https://<your-api-id>.execute-api.<region>.amazonaws.com` *(no trailing slash; using $default stage)*  
	- Click **Save and deploy**.  

6. Configure CORS for the API Gateway:  
    ```powershell
	# Replace with your actual stack name if different
	$stackName = "coffeeshop-manager-app"

	# Pull stack outputs and extract ApiId reliably
	$stack = aws cloudformation describe-stacks --stack-name $stackName | ConvertFrom-Json
	$ApiId  = ($stack.Stacks[0].Outputs | Where-Object { $_.OutputKey -eq "ApiId" }).OutputValue

	# Validate API ID is correct.
	$ApiId
	
	# Retrieve the API base URL for Amplify env var
	$ApiEndpoint = ($stack.Stacks[0].Outputs | Where-Object { $_.OutputKey -match "ApiEndpoint" }).OutputValue
	$ApiEndpoint
	# Expect: https://<api-id>.execute-api.<region>.amazonaws.com

	$cfg = @{
	AllowOrigins = @("$ApiEndpoint","http://localhost:5173")
	AllowMethods = @("GET","POST","PUT","DELETE","OPTIONS")
	AllowHeaders = @("Content-Type","Authorization")
	} | ConvertTo-Json -Compress

	aws apigatewayv2 update-api `
	--api-id $ApiId `
	--cors-configuration $cfg `
	--cli-binary-format raw-in-base64-out
	```

> **Note**: Ensure the AWS CLI user (`aws configure`) or CloudFormation assumed role has sufficient permissions to manage **API Gateways**, **Lambda functions**, **Lambda Layers**, **DynamoDB**, and **IAM resources**.  

## How to Use (Validate End-to-End Performance)  
1. **Deploy the infrastructure** using CloudFormation.  

2. Open the **Amplify URL** (main branch) in a browser.  

3. Test all CRUD operations:  
    - **POST:** Enter **Coffee ID**, **Name**, and **Price (in cents)**; check **Available** if in stock; click **Add Coffee**.  
	- **GET:** Refresh the page (Amplify URL) to list items (GET `/coffee`). Click any item for details (GET `/coffee/{id}`).  
	- **UPDATE:** On the details page, click **Edit**, adjust fields, and **Save** (PUT `/coffee/{id}`).  
	- **DELETE:** On the details page, click **Delete** to remove the item (DELETE `/coffee/{id}`).  

4. *(Optional)* View CloudWatch logs for each Lambda function to verify durations are low and no throttles occur.  
	
## Project Structure  
```plaintext
aws-coffeeshop-performance-efficiency-pillar
├── assets/                              # Images, diagrams, screenshots
│   ├── architecture-diagram.png         # Project architecture diagram
│   └── application-screenshot.png       # UI screenshot
├── cloudformation/                      # AWS SAM template
│   └──  template.yaml                   # Main SAM template
├── CoffeeShopManager/                   # React app with configuration
│   ├── src/                             # Application source code
│   └── package.json                     # Project dependencies
├── src/                                 # Lambda + Layer source
│   └── getCoffee_function/              # GET Lambda function
│       └── getCoffee_lambda.mjs         
│   └── postCoffee_function/             # POST Lambda function
│       └── postCoffee_lambda.mjs        
│   └── updateCoffee_function/           # UPDATE Lambda function
│       └── updateCoffee_lambda.mjs      
│   └── deleteCoffee_function/           # DELETE Lambda function
│       └── deleteCoffee_lambda.mjs      
│   └── layer/                           # Lambda Layer
│       └── nodejs/                      
│           ├── utils.mjs                # Lambda module used by functions    
│           ├── package.json             
│           └── package-lock.json        
├── LICENSE                              
├── README.md                            
└── .gitignore                           
```  

## Screenshot  
![CoffeeShop Manager UI](assets/application-screenshot.png)  
*Figure 2: CoffeeShop Manager UI with an item added (React on Amplify → HTTP API → Lambda → DynamoDB).*  

## Future Enhancements  
- **UI/Graphics refresh:** Replace placeholder graphics with coffee-themed SVG icons; add a proper favicon set and social/OG preview image.  
- **Global Secondary Index for filters:** Add a GSI (e.g., query by `available=true`) to avoid scans as data grows.  
- **Provisioned Concurrency (targeted):** Enable for specific functions if cold starts impact p95 latency during spikes.  
- **Input validation:** Enforce required fields and types with clear UI hints (e.g., price in cents vs. dollars).  
- **Authentication:** Integrate Amazon Cognito for multi-user access control and protected write operations.  

## License  
This project is licensed under the [MIT License](LICENSE).  

---

## Author  
**Patrick Heese**  
Cloud Administrator | Aspiring Cloud Engineer/Architect  
[LinkedIn Profile](https://www.linkedin.com/in/patrick-heese/) | [GitHub Profile](https://github.com/patrick-heese)  

## Acknowledgments  
This project was inspired by a course from [techwithlucy](https://github.com/techwithlucy).  
The CoffeeShop Manager application and Lambda functions were adapted from the author’s original implementation. The frontend was used as-is; the Lambda configuration was modified to use environment variables for portability.  
The architecture diagram included here is my own version, adapted from the original course diagram.  
I designed and developed all Infrastructure as Code (SAM) and project documentation.  
