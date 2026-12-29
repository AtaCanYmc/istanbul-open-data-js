.PHONY: help install build typecheck lint format test test-coverage test-live check clean

help:
	@echo "Kullanılabilir hedefler:"
	@echo "  make install        - Bağımlılıkları kur"
	@echo "  make build          - TypeScript derlemesi (dist/)"
	@echo "  make typecheck      - TypeScript tip denetimi"
	@echo "  make lint           - ESLint ve Prettier kontrolü"
	@echo "  make format         - Prettier ile biçimlendir"
	@echo "  make test           - Çevrimdışı birim testleri"
	@echo "  make test-coverage  - Kapsam raporu ile birim testleri"
	@echo "  make test-live      - Canlı İBB API entegrasyon testleri"
	@echo "  make check          - build + typecheck + lint + test"
	@echo "  make clean          - Derleme ve kapsam çıktılarını temizle"

install:
	npm install

build:
	npm run build

typecheck:
	npm run typecheck

lint:
	npm run lint

format:
	npm run format

test:
	npm test

test-coverage:
	npm run test:coverage

test-live:
	npm run test:live

check: build typecheck lint test

clean:
	rm -rf dist coverage .vitest
