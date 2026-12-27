resource "aws_security_group" "database" {
  name   = "${local.name}-database"
  vpc_id = aws_vpc.main.id

  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_subnet_group" "main" {
  name       = local.name
  subnet_ids = aws_subnet.public[*].id
}

resource "random_password" "database" {
  length  = 30
  special = false
}

resource "aws_db_instance" "main" {
  identifier                = local.name
  engine                    = "postgres"
  engine_version            = "18"
  instance_class            = "db.t4g.micro"
  allocated_storage         = 20
  storage_type              = "gp3"
  storage_encrypted         = true
  publicly_accessible       = true
  backup_retention_period   = 7
  final_snapshot_identifier = "${local.name}-final"
  deletion_protection       = true
  db_name                   = "app"
  username                  = "app"
  password                  = random_password.database.result
  db_subnet_group_name      = aws_db_subnet_group.main.name
  vpc_security_group_ids    = [aws_security_group.database.id]
}

resource "aws_secretsmanager_secret" "server" {
  name                    = "${local.name}/server"
  recovery_window_in_days = 0
}

resource "aws_secretsmanager_secret_version" "server" {
  secret_id = aws_secretsmanager_secret.server.id
  secret_string = jsonencode({
    database = {
      host     = aws_db_instance.main.address
      port     = aws_db_instance.main.port
      username = aws_db_instance.main.username
      password = random_password.database.result
      dbname   = aws_db_instance.main.db_name
    }
    domain = aws_cloudfront_distribution.main.domain_name
  })
}
