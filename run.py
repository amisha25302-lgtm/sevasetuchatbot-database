import json
import os
import subprocess
import sys

def validate_json_schema(filepath):
    """Validates the structure of the generated JSON file."""
    if not os.path.exists(filepath):
        print(f"Error: {filepath} does not exist.")
        return False
        
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except json.JSONDecodeError as e:
        print(f"Error: Failed to parse JSON: {e}")
        return False
        
    if not isinstance(data, list):
        print("Error: JSON root must be a list of services.")
        return False
        
    print(f"\n--- Validating {len(data)} records ---")
    
    required_keys = {
        "service_id", "service_name", "service_name_hi", "department", "department_code",
        "service_type", "eligibility", "documents", "documents_summary_en", "documents_summary_hi",
        "application_fee", "processing_time_days", "apply_url", "redirect_chain",
        "redirect_depth", "how_to_apply", "grievance_officer", "scraped_at", "status"
    }
    
    success_count = 0
    incomplete_count = 0
    errors = 0
    
    for idx, item in enumerate(data):
        missing = required_keys - set(item.keys())
        if missing:
            print(f"Record {idx} (Serial {item.get('service_id', 'Unknown')}) is missing keys: {missing}")
            errors += 1
            continue
            
        # Validate data types
        if not isinstance(item["service_id"], str) or not item["service_id"]:
            print(f"Record {idx}: service_id must be a non-empty string.")
            errors += 1
            
        if item["service_type"] not in ["direct_apply", "redirect"]:
            print(f"Record {idx}: service_type must be direct_apply or redirect.")
            errors += 1
            
        if not isinstance(item["documents"], list):
            print(f"Record {idx}: documents must be a list.")
            errors += 1
            
        for g_idx, g in enumerate(item.get("documents", [])):
            g_keys = {"group_id", "document_type", "mandatory", "selection_rule", "min_required", "options", "format"}
            g_missing = g_keys - set(g.keys())
            if g_missing:
                print(f"Record {idx} Doc Group {g_idx} is missing keys: {g_missing}")
                errors += 1
                
        if item["status"] not in ["success", "incomplete_data"]:
            print(f"Record {idx}: status must be success or incomplete_data.")
            errors += 1
            
        if item["status"] == "success":
            success_count += 1
        else:
            incomplete_count += 1
            
    print(f"Validation Finished.")
    print(f"  Total records: {len(data)}")
    print(f"  Valid & Success status: {success_count}")
    print(f"  Valid & Incomplete status: {incomplete_count}")
    print(f"  Format/Schema errors: {errors}")
    
    return errors == 0

def main():
    print("Executing runner script...")
    
    # 1. Run the scraper on 10 services as a quick test
    print("\n[TEST RUN] Scraping first 10 services to verify schema and connectivity...")
    test_json = "test_services_data.json"
    cmd = [sys.executable, "scraper.py", "--limit", "10", "--output", test_json, "--threads", "5"]
    result = subprocess.run(cmd, capture_output=True, text=True)
    
    print(result.stdout)
    if result.stderr:
        print("Scraper Stderr:", result.stderr)
        
    if result.returncode != 0:
        print(f"Test run failed with exit code {result.returncode}")
        sys.exit(1)
        
    # 2. Validate the test output
    print("\n[VALIDATION] Validating test run output...")
    is_valid = validate_json_schema(test_json)
    if not is_valid:
        print("Schema validation failed for test run. Please inspect the code.")
        sys.exit(1)
        
    print("\n[SUCCESS] Test run and validation succeeded!")
    
    # 3. Ask if we want to run the full scrape
    print("\nTo run the full scrape, run:")
    print("  python scraper.py --output services_data.json --threads 15")
    print("Then to validate, run:")
    print("  python run.py --validate services_data.json")

if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--validate':
        validate_json_schema(sys.argv[2])
    else:
        main()
