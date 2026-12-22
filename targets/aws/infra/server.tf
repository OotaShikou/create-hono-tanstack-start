locals {
  server_environment = merge(
    {
      SERVER_SECRET_ARN   = aws_secretsmanager_secret.server.arn
      NOTES_TOPIC_ARN     = aws_sns_topic.notes.arn
      NODE_EXTRA_CA_CERTS = "/var/runtime/ca-cert.pem"
    },
    {
      for name, value in {
        BETTER_AUTH_SECRET   = var.better_auth_secret
        GOOGLE_CLIENT_ID     = var.google_client_id
        GOOGLE_CLIENT_SECRET = var.google_client_secret
        GITHUB_CLIENT_ID     = var.github_client_id
        GITHUB_CLIENT_SECRET = var.github_client_secret
      } : name => value if value != ""
    },
  )
}

data "archive_file" "server" {
  type             = "zip"
  source_dir       = "${path.module}/../apps/server/dist/aws"
  excludes         = ["functions/**"]
  output_path      = "${path.module}/build/server.zip"
  output_file_mode = "0666"
}

data "aws_iam_policy_document" "assume_lambda" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_cloudwatch_log_group" "server" {
  name              = "/aws/lambda/${local.name}-server"
  retention_in_days = 30
}

resource "aws_iam_role" "server" {
  name               = "${local.name}-server"
  assume_role_policy = data.aws_iam_policy_document.assume_lambda.json
}

data "aws_iam_policy_document" "server" {
  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.server.arn}:*"]
  }

  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [aws_secretsmanager_secret.server.arn]
  }

  statement {
    actions   = ["sns:Publish"]
    resources = [aws_sns_topic.notes.arn]
  }
}

resource "aws_iam_role_policy" "server" {
  name   = "server"
  role   = aws_iam_role.server.id
  policy = data.aws_iam_policy_document.server.json
}

resource "aws_lambda_function" "server" {
  function_name    = "${local.name}-server"
  role             = aws_iam_role.server.arn
  runtime          = local.lambda_runtime
  architectures    = ["arm64"]
  handler          = "lambda.handler"
  filename         = data.archive_file.server.output_path
  source_code_hash = data.archive_file.server.output_base64sha256
  memory_size      = 1024
  timeout          = 30

  environment {
    variables = local.server_environment
  }

  depends_on = [aws_cloudwatch_log_group.server, aws_iam_role_policy.server]
}

resource "aws_apigatewayv2_api" "server" {
  name          = "${local.name}-server"
  protocol_type = "HTTP"
}

resource "aws_apigatewayv2_integration" "server" {
  api_id                 = aws_apigatewayv2_api.server.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.server.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "server" {
  api_id    = aws_apigatewayv2_api.server.id
  route_key = "$default"
  target    = "integrations/${aws_apigatewayv2_integration.server.id}"
}

resource "aws_apigatewayv2_stage" "server" {
  api_id      = aws_apigatewayv2_api.server.id
  name        = "$default"
  auto_deploy = true
}

resource "aws_lambda_permission" "server" {
  statement_id  = "AllowApiGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.server.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.server.execution_arn}/*/*"
}
