import { existsSync } from 'node:fs'
import { App, CfnOutput, Duration, Stack } from 'aws-cdk-lib'
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront'
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins'
import * as ec2 from 'aws-cdk-lib/aws-ec2'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import * as rds from 'aws-cdk-lib/aws-rds'

const local = Boolean(process.env.AWS_ENDPOINT_URL)

const ENV_FILE = local ? '../../.env.aws.local' : '../../.env.aws'

if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)

const ENVIRONMENT_NAMES = [
  'BETTER_AUTH_SECRET',
  'BETTER_AUTH_URL',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GITHUB_CLIENT_ID',
  'GITHUB_CLIENT_SECRET',
]

const environment: Record<string, string> = {
  NODE_EXTRA_CA_CERTS: local ? '/var/task/floci-ca.pem' : '/var/runtime/ca-cert.pem',
}
for (const name of ENVIRONMENT_NAMES) {
  const value = process.env[name]
  if (value) environment[name] = value
}

const stack = new Stack(new App(), 'my-app')

const vpc = new ec2.Vpc(stack, 'Vpc', {
  maxAzs: 2,
  natGateways: 0,
  subnetConfiguration: [{ name: 'public', subnetType: ec2.SubnetType.PUBLIC }],
})

const database = new rds.DatabaseInstance(stack, 'Database', {
  engine: rds.DatabaseInstanceEngine.postgres({ version: rds.PostgresEngineVersion.VER_18 }),
  instanceType: ec2.InstanceType.of(ec2.InstanceClass.BURSTABLE4_GRAVITON, ec2.InstanceSize.MICRO),
  allocatedStorage: 20,
  storageType: rds.StorageType.GP3,
  storageEncrypted: true,
  vpc,
  vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
  publiclyAccessible: true,
  credentials: rds.Credentials.fromGeneratedSecret('app'),
  databaseName: 'app',
})
database.connections.allowFrom(ec2.Peer.anyIpv4(), ec2.Port.tcp(5432))

const secret = database.secret!

const server = new lambda.Function(stack, 'Server', {
  runtime: lambda.Runtime.NODEJS_26_X,
  architecture: lambda.Architecture.ARM_64,
  handler: 'lambda.handler',
  code: lambda.Code.fromAsset('dist/aws'),
  memorySize: 1024,
  timeout: Duration.seconds(30),
  environment: { ...environment, DATABASE_SECRET_ARN: secret.secretArn },
})
secret.grantRead(server)

const functionUrl = server.addFunctionUrl({ authType: lambda.FunctionUrlAuthType.NONE })

const behavior = {
  origin: new origins.FunctionUrlOrigin(functionUrl),
  viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
}

const distribution = new cloudfront.Distribution(stack, 'Distribution', {
  defaultBehavior: {
    ...behavior,
    allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
    cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
    originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
  },
  additionalBehaviors: {
    '/assets/*': {
      ...behavior,
      cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      compress: true,
    },
  },
})

new CfnOutput(stack, 'Url', {
  value: local ? functionUrl.url : `https://${distribution.distributionDomainName}`,
})
