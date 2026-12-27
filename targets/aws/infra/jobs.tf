resource "aws_sns_topic" "jobs" {
  name = "${local.name}-jobs"
}

resource "aws_sqs_queue" "jobs_dead_letter" {
  name = "${local.name}-jobs-dlq"
}

resource "aws_sqs_queue" "jobs" {
  name                       = "${local.name}-jobs"
  visibility_timeout_seconds = 60

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.jobs_dead_letter.arn
    maxReceiveCount     = 3
  })
}

data "aws_iam_policy_document" "jobs_queue" {
  statement {
    actions   = ["sqs:SendMessage"]
    resources = [aws_sqs_queue.jobs.arn]

    principals {
      type        = "Service"
      identifiers = ["sns.amazonaws.com"]
    }

    condition {
      test     = "ArnEquals"
      variable = "aws:SourceArn"
      values   = [aws_sns_topic.jobs.arn]
    }
  }
}

resource "aws_sqs_queue_policy" "jobs" {
  queue_url = aws_sqs_queue.jobs.url
  policy    = data.aws_iam_policy_document.jobs_queue.json
}

resource "aws_sns_topic_subscription" "jobs" {
  topic_arn            = aws_sns_topic.jobs.arn
  protocol             = "sqs"
  endpoint             = aws_sqs_queue.jobs.arn
  raw_message_delivery = true
  depends_on           = [aws_sqs_queue_policy.jobs]
}

data "archive_file" "jobs" {
  type             = "zip"
  source_dir       = "${path.module}/../apps/server/dist/aws/lambda/jobs"
  output_path      = "${path.module}/build/jobs.zip"
  output_file_mode = "0666"
}

resource "aws_cloudwatch_log_group" "jobs" {
  name              = "/aws/lambda/${local.name}-jobs"
  retention_in_days = 30
}

resource "aws_iam_role" "jobs" {
  name               = "${local.name}-jobs"
  assume_role_policy = data.aws_iam_policy_document.assume_lambda.json
}

data "aws_iam_policy_document" "jobs" {
  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.jobs.arn}:*"]
  }

  statement {
    actions   = ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"]
    resources = [aws_sqs_queue.jobs.arn]
  }
}

resource "aws_iam_role_policy" "jobs" {
  name   = "jobs"
  role   = aws_iam_role.jobs.id
  policy = data.aws_iam_policy_document.jobs.json
}

resource "aws_lambda_function" "jobs" {
  function_name    = "${local.name}-jobs"
  role             = aws_iam_role.jobs.arn
  runtime          = local.lambda_runtime
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.jobs.output_path
  source_code_hash = data.archive_file.jobs.output_base64sha256
  memory_size      = 256
  timeout          = 10

  environment {
    variables = {
      NOTES_BUCKET = aws_s3_bucket.notes.bucket
    }
  }

  depends_on = [aws_cloudwatch_log_group.jobs, aws_iam_role_policy.jobs]
}

resource "aws_lambda_event_source_mapping" "jobs" {
  event_source_arn = aws_sqs_queue.jobs.arn
  function_name    = aws_lambda_function.jobs.arn
  batch_size       = 1
}
