resource "aws_sns_topic" "notes" {
  name = "${local.name}-notes"
}

resource "aws_sqs_queue" "notes_dead_letter" {
  name = "${local.name}-notes-dlq"
}

resource "aws_sqs_queue" "notes" {
  name                       = "${local.name}-notes"
  visibility_timeout_seconds = 60

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.notes_dead_letter.arn
    maxReceiveCount     = 3
  })
}

data "aws_iam_policy_document" "notes_queue" {
  statement {
    actions   = ["sqs:SendMessage"]
    resources = [aws_sqs_queue.notes.arn]

    principals {
      type        = "Service"
      identifiers = ["sns.amazonaws.com"]
    }

    condition {
      test     = "ArnEquals"
      variable = "aws:SourceArn"
      values   = [aws_sns_topic.notes.arn]
    }
  }
}

resource "aws_sqs_queue_policy" "notes" {
  queue_url = aws_sqs_queue.notes.url
  policy    = data.aws_iam_policy_document.notes_queue.json
}

resource "aws_sns_topic_subscription" "notes" {
  topic_arn            = aws_sns_topic.notes.arn
  protocol             = "sqs"
  endpoint             = aws_sqs_queue.notes.arn
  raw_message_delivery = true
  depends_on           = [aws_sqs_queue_policy.notes]
}

resource "random_id" "notes_bucket" {
  byte_length = 4
}

resource "aws_s3_bucket" "notes" {
  bucket        = "${local.name}-notes-${random_id.notes_bucket.hex}"
  force_destroy = true
}

data "archive_file" "notes_worker" {
  type             = "zip"
  source_file      = "${path.module}/../apps/server/dist/aws/functions/worker.mjs"
  output_path      = "${path.module}/build/notes-worker.zip"
  output_file_mode = "0666"
}

resource "aws_cloudwatch_log_group" "notes_worker" {
  name              = "/aws/lambda/${local.name}-notes-worker"
  retention_in_days = 30
}

resource "aws_iam_role" "notes_worker" {
  name               = "${local.name}-notes-worker"
  assume_role_policy = data.aws_iam_policy_document.assume_lambda.json
}

data "aws_iam_policy_document" "notes_worker" {
  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.notes_worker.arn}:*"]
  }

  statement {
    actions   = ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"]
    resources = [aws_sqs_queue.notes.arn]
  }

  statement {
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.notes.arn}/notes/*"]
  }
}

resource "aws_iam_role_policy" "notes_worker" {
  name   = "notes-worker"
  role   = aws_iam_role.notes_worker.id
  policy = data.aws_iam_policy_document.notes_worker.json
}

resource "aws_lambda_function" "notes_worker" {
  function_name    = "${local.name}-notes-worker"
  role             = aws_iam_role.notes_worker.arn
  runtime          = local.lambda_runtime
  architectures    = ["arm64"]
  handler          = "worker.handler"
  filename         = data.archive_file.notes_worker.output_path
  source_code_hash = data.archive_file.notes_worker.output_base64sha256
  memory_size      = 256
  timeout          = 10

  environment {
    variables = {
      NOTES_BUCKET = aws_s3_bucket.notes.bucket
    }
  }

  depends_on = [aws_cloudwatch_log_group.notes_worker, aws_iam_role_policy.notes_worker]
}

resource "aws_lambda_event_source_mapping" "notes_worker" {
  event_source_arn = aws_sqs_queue.notes.arn
  function_name    = aws_lambda_function.notes_worker.arn
  batch_size       = 1
}
