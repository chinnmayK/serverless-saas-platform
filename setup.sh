#!/bin/bash

################################################################################
# FlowDesk Local Development Setup Script
# One command to set up the entire local development environment
#
# Usage: bash setup.sh [install|start|stop|clean|reset]
# Or just: bash setup.sh (defaults to install + start)
################################################################################

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Configuration
PROJECT_NAME="FlowDesk"
DOCKER_COMPOSE_FILE="docker-compose.yml"
ENV_FILE=".env.local"
ENV_EXAMPLE_FILE=".env.example"
NODE_VERSION="18.17.1"
REQUIRED_DOCKER_VERSION="20.10.0"

################################################################################
# Helper Functions
################################################################################

log_info() {
  echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
  echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warn() {
  echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
  echo -e "${RED}[ERROR]${NC} $1"
}

print_section() {
  echo ""
  echo -e "${BLUE}════════════════════════════════════════════════════════════════${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}════════════════════════════════════════════════════════════════${NC}"
  echo ""
}

check_command() {
  if ! command -v "$1" &> /dev/null; then
    return 1
  fi
  return 0
}

get_command_version() {
  $1 --version 2>/dev/null | head -n1 || echo "unknown"
}

compare_versions() {
  # Simple version comparison (assumes semantic versioning)
  printf '%s\n' "$1" "$2" | sort -V | head -n1 | grep -q "^${1}"
}

################################################################################
# Prerequisite Checks
################################################################################

check_prerequisites() {
  print_section "Checking Prerequisites"

  local missing_tools=0

  # Check Node.js
  if check_command node; then
    local node_version=$(node --version | cut -d'v' -f2)
    log_success "Node.js found: $node_version"
  else
    log_error "Node.js not found"
    log_info "Install Node.js: https://nodejs.org/ (recommended v18+)"
    missing_tools=$((missing_tools + 1))
  fi

  # Check npm
  if check_command npm; then
    local npm_version=$(npm --version)
    log_success "npm found: $npm_version"
  else
    log_error "npm not found (should come with Node.js)"
    missing_tools=$((missing_tools + 1))
  fi

  # Check Docker
  if check_command docker; then
    local docker_version=$(docker --version | grep -oP '\d+\.\d+\.\d+' | head -1)
    log_success "Docker found: $docker_version"
    if ! compare_versions "$REQUIRED_DOCKER_VERSION" "$docker_version"; then
      log_warn "Docker version $docker_version is older than recommended $REQUIRED_DOCKER_VERSION"
    fi
  else
    log_error "Docker not found"
    log_info "Install Docker: https://docs.docker.com/get-docker/"
    missing_tools=$((missing_tools + 1))
  fi

  # Check Docker Compose
  if check_command docker-compose; then
    local dc_version=$(docker-compose --version | grep -oP '\d+\.\d+\.\d+' | head -1)
    log_success "Docker Compose found: $dc_version"
  else
    log_warn "docker-compose command not found (checking for docker compose)"
    if docker compose version &>/dev/null; then
      log_success "Docker Compose V2 found"
    else
      log_error "Docker Compose not found"
      log_info "Install Docker Compose: https://docs.docker.com/compose/install/"
      missing_tools=$((missing_tools + 1))
    fi
  fi

  # Check Git
  if check_command git; then
    local git_version=$(git --version | cut -d' ' -f3)
    log_success "Git found: $git_version"
  else
    log_warn "Git not found (optional, but recommended)"
  fi

  if [ $missing_tools -gt 0 ]; then
    log_error "$missing_tools required tool(s) missing. Please install them and try again."
    exit 1
  fi

  log_success "All prerequisites satisfied"
}

################################################################################
# Environment Setup
################################################################################

setup_environment() {
  print_section "Setting Up Environment"

  # Create .env.local from .env.example if it doesn't exist
  if [ ! -f "$ENV_FILE" ]; then
    log_info "Creating $ENV_FILE from $ENV_EXAMPLE_FILE"
    if [ -f "$ENV_EXAMPLE_FILE" ]; then
        cp "$ENV_EXAMPLE_FILE" "$ENV_FILE"
        log_success "Created $ENV_FILE"
        log_warn "Please edit $ENV_FILE and add your AWS credentials and configuration"
    else
        log_warn "$ENV_EXAMPLE_FILE not found. Creating a blank $ENV_FILE"
        touch "$ENV_FILE"
    fi
  else
    log_success "$ENV_FILE already exists"
  fi

  # Check if .env.local has been configured
  if grep -q "your_access_key_here" "$ENV_FILE" 2>/dev/null; then
    log_warn "⚠️  WARNING: .env.local contains placeholder values!"
    log_warn "Please edit $ENV_FILE and replace:"
    log_warn "  - AWS_ACCESS_KEY_ID"
    log_warn "  - AWS_SECRET_ACCESS_KEY"
    log_warn "  - COGNITO_USER_POOL_ID"
    log_warn "  - COGNITO_CLIENT_ID"
    echo ""
    read -p "Continue anyway? (y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
      log_error "Setup cancelled"
      exit 1
    fi
  fi
}

################################################################################
# Dependencies Installation
################################################################################

install_dependencies() {
  print_section "Installing Dependencies"

  # Check if node_modules exists
  if [ -d "node_modules" ] && [ -f "package.json" ]; then
    log_info "Root node_modules already exist, skipping root npm install"
  else
    if [ -f "package.json" ]; then
      log_info "Installing root dependencies"
      npm install
      log_success "Root dependencies installed"
    fi
  fi

  # Install dependencies for each service
  local services=(
    "control-plane/tenant-service"
    "control-plane/user-service"
    "control-plane/billing-service"
    "control-plane/feature-service"
    "control-plane/plugin-service"
    "control-plane/provisioning-service"
    "data-plane/task-service"
    "data-plane/file-service"
    "data-plane/user-service"
    "data-plane/analytics-service"
  )

  for service in "${services[@]}"; do
    if [ -f "$service/package.json" ]; then
      log_info "Installing dependencies for $service"
      (cd "$service" && npm install)
      log_success "Installed: $service"
    else
      log_warn "No package.json found in $service, skipping"
    fi
  done

  log_success "All dependencies installed"
}

################################################################################
# Docker Setup
################################################################################

docker_build() {
  print_section "Building Docker Images"

  log_info "This may take a few minutes..."

  if command -v docker-compose &> /dev/null; then
    docker-compose build
  else
    docker compose build
  fi

  log_success "Docker images built successfully"
}

docker_start() {
  print_section "Starting Docker Containers"

  if command -v docker-compose &> /dev/null; then
    docker-compose up -d
  else
    docker compose up -d
  fi

  log_success "Docker containers started"
  log_info "Waiting for services to be healthy..."

  # Wait for services to be ready
  sleep 10

  if command -v docker-compose &> /dev/null; then
    docker-compose ps
  else
    docker compose ps
  fi
}

docker_stop() {
  print_section "Stopping Docker Containers"

  if command -v docker-compose &> /dev/null; then
    docker-compose down
  else
    docker compose down
  fi

  log_success "Docker containers stopped"
}

docker_clean() {
  print_section "Cleaning Docker Images and Containers"

  read -p "This will remove all FlowDesk containers and images. Continue? (y/n) " -n 1 -r
  echo ""
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    log_warn "Cleanup cancelled"
    return
  fi

  if command -v docker-compose &> /dev/null; then
    docker-compose down -v
  else
    docker compose down -v
  fi

  # Remove images
  docker rmi flowdesk-tenant-service flowdesk-task-service flowdesk-file-service flowdesk-user-service flowdesk-analytics-service 2>/dev/null || true

  log_success "Cleanup complete"
}

################################################################################
# Database Initialization
################################################################################

initialize_database() {
  print_section "Initializing Database"

  log_info "Waiting for LocalStack to be ready..."
  sleep 5

  log_info "Creating DynamoDB tables..."

  # Define tables to create
  local tables=(
    "flowdesk-tenants"
    "flowdesk-users"
    "flowdesk-tasks"
    "flowdesk-files"
    "flowdesk-usage"
    "flowdesk-features"
    "flowdesk-webhooks"
    "flowdesk-plugins"
    "flowdesk-subscriptions"
  )

  for table in "${tables[@]}"; do
    log_info "Creating table: $table"
    docker exec flowdesk-localstack awslocal dynamodb create-table \
      --table-name "$table" \
      --attribute-definitions AttributeName=id,AttributeType=S \
      --key-schema AttributeName=id,KeyType=HASH \
      --billing-mode PAY_PER_REQUEST \
      --region us-east-1 2>/dev/null || log_warn "Table $table may already exist"
  done

  log_success "Database initialization complete"
}

################################################################################
# Service Health Check
################################################################################

check_services() {
  print_section "Checking Service Health"

  local services=(
    "tenant-service:3001"
    "task-service:3010"
    "file-service:3011"
    "user-service:3012"
    "analytics-service:3013"
  )

  for service_port in "${services[@]}"; do
    IFS=':' read -r service port <<< "$service_port"
    log_info "Checking $service on port $port..."
    if curl -s http://localhost:$port/health > /dev/null 2>&1; then
      log_success "$service is healthy"
    else
      log_warn "$service may not be ready yet"
    fi
  done

  echo ""
  log_success "Service health check complete"
}

################################################################################
# Print Service URLs
################################################################################

print_service_urls() {
  print_section "Service URLs"

  echo "Control Plane Services:"
  echo "  Tenant Service:   http://localhost:3001"
  echo "  Billing Service:  http://localhost:3002"
  echo "  Feature Service:  http://localhost:3003"
  echo ""
  echo "Data Plane Services:"
  echo "  Task Service:     http://localhost:3010"
  echo "  File Service:     http://localhost:3011"
  echo "  User Service:     http://localhost:3012"
  echo "  Analytics Service: http://localhost:3013"
  echo ""
  echo "LocalStack (AWS Emulation):"
  echo "  Endpoint:         http://localhost:4566"
  echo ""
  echo "Optional Services (if enabled in docker-compose.override.yml):"
  echo "  Prometheus:       http://localhost:9090"
  echo "  Grafana:          http://localhost:3050"
  echo "  Kibana:           http://localhost:5601"
  echo "  Jaeger:           http://localhost:16686"
  echo ""
}

################################################################################
# Main Command Handler
################################################################################

show_usage() {
  cat << EOF
${BLUE}FlowDesk Development Setup${NC}

Usage: bash setup.sh [COMMAND]

Commands:
  install         Install dependencies and configure environment (default)
  start           Start Docker containers
  stop            Stop Docker containers
  restart         Restart Docker containers
  clean           Remove all Docker containers and images
  reset           Full reset (clean + install + start)
  logs            Show Docker logs
  status          Show container status
  help            Show this help message

Examples:
  bash setup.sh                 # Install dependencies and start services
  bash setup.sh start          # Start services
  bash setup.sh stop           # Stop services
  bash setup.sh reset          # Full reset of environment
  bash setup.sh logs           # Show logs
  bash setup.sh status         # Check status

Environment Variables:
  SKIP_DOCKER      Skip Docker build and startup (only install npm deps)
  USE_LOCALSTACK   Use LocalStack for AWS emulation (default: true)

EOF
}

main() {
  local command="${1:-install}"

  # Handle help
  if [ "$command" = "help" ] || [ "$command" = "-h" ] || [ "$command" = "--help" ]; then
    show_usage
    exit 0
  fi

  case "$command" in
    install)
      check_prerequisites
      setup_environment
      install_dependencies
      docker_build
      docker_start
      sleep 10
      initialize_database
      check_services
      print_service_urls
      log_success "Setup complete! Services are running."
      ;;
    start)
      docker_start
      sleep 5
      check_services
      print_service_urls
      log_success "Services started"
      ;;
    stop)
      docker_stop
      ;;
    restart)
      docker_stop
      sleep 2
      docker_start
      sleep 5
      check_services
      print_service_urls
      log_success "Services restarted"
      ;;
    clean)
      docker_clean
      ;;
    reset)
      log_warn "This will perform a full reset of your local environment"
      read -p "Continue? (y/n) " -n 1 -r
      echo ""
      if [[ $REPLY =~ ^[Yy]$ ]]; then
        docker_clean
        rm -rf node_modules
        find . -name node_modules -type d -exec rm -rf {} + 2>/dev/null || true
        setup_environment
        install_dependencies
        docker_build
        docker_start
        sleep 10
        initialize_database
        check_services
        print_service_urls
        log_success "Reset complete!"
      fi
      ;;
    logs)
      if command -v docker-compose &> /dev/null; then
        docker-compose logs -f
      else
        docker compose logs -f
      fi
      ;;
    status)
      if command -v docker-compose &> /dev/null; then
        docker-compose ps
      else
        docker compose ps
      fi
      ;;
    *)
      log_error "Unknown command: $command"
      echo ""
      show_usage
      exit 1
      ;;
  esac
}

# Run main function
main "$@"
