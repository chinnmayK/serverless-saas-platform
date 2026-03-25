backend-init:
	cd infrastructure/backend && terraform init && terraform apply -auto-approve

dev-init:
	cd infrastructure/environments/dev && terraform init

dev-plan:
	cd infrastructure/environments/dev && terraform plan

dev-apply:
	cd infrastructure/environments/dev && terraform apply

dev-destroy:
	cd infrastructure/environments/dev && terraform destroy
