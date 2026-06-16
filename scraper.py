import requests
from bs4 import BeautifulSoup
import re
import os
import json
import urllib.parse
from datetime import datetime, timezone
from concurrent.futures import ThreadPoolExecutor, as_completed
import argparse
import sys
from requests.adapters import HTTPAdapter
from urllib3.util import Retry
import urllib3

# Disable SSL warning logs
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# Ensure UTF-8 output in Windows console if redirected
sys.stdout.reconfigure(encoding='utf-8')

# Department code and grievance officer mappings
DEPT_MAPPING = {
    'Agriculture Development and Farmer Welfare and Bio-Technology Department': ('ADFW', 'Director of Agriculture'),
    'Animal Husbandry': ('AH', 'Director of Animal Husbandry'),
    'Co-operation': ('CO', 'Registrar Cooperative Societies'),
    'Commerce and Industry Department': ('CI', 'Director of Industries'),
    'Commercial Tax': ('CT', 'Commissioner of Commercial Tax'),
    'Culture & Language': ('CL', 'Director of Culture'),
    'Electronics and Information Technology  Department': ('EIT', 'Nodal Officer CHiPS'),
    'Energy Department': ('E', 'Chief Electrical Inspector'),
    'Finance': ('FIN', 'Joint Director Finance'),
    'Fisheries': ('FISH', 'Director of Fisheries'),
    'Forest & Climate Change Department': ('FCC', 'Divisional Forest Officer (DFO)'),
    'General Administration': ('GAD', 'Deputy Secretary GAD'),
    'Government Printing and Stationery Department': ('GPS', 'Controller of Printing'),
    'Health & Family Welfare & Medical Education Department': ('HFWM', 'Chief Medical and Health Officer (CMHO)'),
    'Home': ('HOME', 'Superintendent of Police (SP)'),
    'Housing and Environment': ('HE', 'Chief Executive Officer (CEO) CGHB'),
    'Labour': ('LAB', 'Labour Officer / Labour Inspector'),
    'Legal Metrology Department': ('LM', 'Assistant Controller Legal Metrology'),
    'Panchayat & Rural Development': ('PRD', 'Chief Executive Officer (CEO) Janpad Panchayat'),
    'Planning, Economics and Statistics Department': ('PES', 'District Statistical Officer'),
    'Public Works': ('PWD', 'Executive Engineer PWD'),
    'Revenue and disaster management Department': ('REV', 'Tehsildar / Sub-Divisional Officer (SDO)'),
    'Rural Industry  Department': ('RI', 'General Manager District Industries Centre'),
    'School Education': ('SE', 'District Education Officer (DEO)'),
    'Social Welfare': ('SW', 'District Social Welfare Officer'),
    'Sports & Youth Welfare': ('SYW', 'District Sports Officer'),
    'Technical Education, Skill Development and Employment  Department': ('TESD', 'Principal ITI / Employment Officer'),
    'Tourism': ('TOUR', 'Managing Director Tourism Board'),
    'Transport': ('TRANS', 'Regional Transport Officer (RTO)'),
    'Tribal and scheduled caste  Department': ('TSC', 'Assistant Commissioner Tribal Development'),
    'Urban Administration and development  Department': ('UAD', 'Commissioner / Chief Municipal Officer (CMO)'),
    'Water Resources Department': ('WRD', 'Executive Engineer WRD'),
    'Women and Child Development': ('WCD', 'District Programme Officer WCD')
}

BASE_URL = 'https://cgedistrict.cgstate.gov.in/'

def get_session():
    """Create a requests session with retries and timeout headers."""
    session = requests.Session()
    session.verify = False  # Ignore SSL certification errors
    retry_strategy = Retry(
        total=5,
        backoff_factor=1.0,
        status_forcelist=[429, 500, 502, 503, 504],
        raise_on_status=False
    )
    adapter = HTTPAdapter(max_retries=retry_strategy)
    session.mount('http://', adapter)
    session.mount('https://', adapter)
    session.headers.update({
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    })
    return session

def get_dept_details(dept_name):
    """Retrieve code and grievance officer for a department."""
    clean_name = dept_name.strip()
    if clean_name in DEPT_MAPPING:
        return DEPT_MAPPING[clean_name]
    
    # Auto-generate if not in dictionary
    words = [w for w in clean_name.replace('&', ' ').replace('-', ' ').split() 
             if w.lower() not in ['department', 'and', 'of', 'for', 'to']]
    code = "".join([w[0].upper() for w in words[:4]])
    return code, "Departmental Nodal Officer"

def parse_document_table(soup, is_hi=False):
    """Parse the Required Documents table following the grouping and logic rules."""
    tables = soup.find_all('table')
    if not tables:
        return [], "success"
    
    # Normally the first/only table on page
    table = tables[0]
    rows = table.find_all('tr')
    if len(rows) <= 1:
        return [], "success"
    
    groups = []
    status = "success"
    
    for row in rows[1:]:  # Skip header row
        cols = [td.text.strip() for td in row.find_all('td')]
        if len(cols) < 5:
            continue
        
        sl_no = cols[0]
        doc_type = cols[1]
        app_doc = cols[2]
        mandatory_str = cols[3]
        format_str = cols[4]
        
        # Determine if it's starting a new group
        if sl_no != "" or doc_type != "":
            # Yes is mandatory. Check for both EN and HI representations of Yes/No
            is_mandatory = mandatory_str.lower() in ['yes', 'हाँ', 'true']
            group = {
                "group_id": len(groups) + 1,
                "document_type": doc_type,
                "mandatory": is_mandatory,
                "options": [app_doc] if app_doc else [],
                "format": format_str if format_str else None
            }
            groups.append(group)
        else:
            # Add option to current active group
            if groups:
                if app_doc:
                    groups[-1]['options'].append(app_doc)
                if format_str and not groups[-1]['format']:
                    groups[-1]['format'] = format_str

    # Post-process groups for logic rules and deduping
    for g in groups:
        # 1. Deduplicate within options array preserving order
        g['options'] = list(dict.fromkeys(g['options']))
        
        # 2. Handle empty document cells
        if len(g['options']) == 1 and g['options'][0] == "":
            g['options'] = []
            status = "incomplete_data"
            g['selection_rule'] = "ALL"
            g['min_required'] = 1 if g['mandatory'] else 0
            continue
            
        if len(g['options']) == 0:
            status = "incomplete_data"
            g['selection_rule'] = "ALL"
            g['min_required'] = 1 if g['mandatory'] else 0
            continue
            
        # 3. Apply mandatory rules
        if g['mandatory']:
            if len(g['options']) > 1:
                g['selection_rule'] = "ANY_ONE"
                g['min_required'] = 1
            else:
                g['selection_rule'] = "ALL"
                g['min_required'] = 1
        else:
            g['selection_rule'] = "OPTIONAL"
            g['min_required'] = 0
            
    return groups, status

def generate_summary_string(groups, is_hi=False):
    """Generate human-readable document summary sentence in EN or HI."""
    if not groups:
        return ""
    
    parts = []
    for g in groups:
        options = g['options']
        if not options:
            continue
        
        # Format individual group string
        if g['selection_rule'] == "ANY_ONE":
            if is_hi:
                grp_str = "निम्न में से कोई एक: " + " / ".join(options)
            else:
                grp_str = "Any one of: " + " / ".join(options)
        elif g['selection_rule'] == "ALL":
            grp_str = " + ".join(options)
        else:  # OPTIONAL
            if is_hi:
                if len(options) > 1:
                    grp_str = "(वैकल्पिक) " + " / ".join(options)
                else:
                    grp_str = "(वैकल्पिक) " + options[0]
            else:
                if len(options) > 1:
                    grp_str = "(Optional) " + " / ".join(options)
                else:
                    grp_str = "(Optional) " + options[0]
        
        parts.append(grp_str)
        
    return " + ".join(parts)

def scrape_index_page(session, lang='en'):
    """Fetch index page and extract table rows."""
    url = f"{BASE_URL}ServiceListHomeNew.do?lang={lang}&flag=1&dataId=100"
    print(f"Fetching index page for lang={lang}...")
    res = session.get(url, timeout=30)
    if res.status_code != 200:
        print(f"Error fetching index lang={lang}: Status {res.status_code}")
        return {}
    
    soup = BeautifulSoup(res.text, 'html.parser')
    table = soup.find('table', id='example')
    if not table:
        print(f"Table 'example' not found in lang={lang} index")
        return {}
        
    rows = table.find_all('tr')
    services = {}
    
    for row in rows[1:]:  # Skip headers
        cols = row.find_all('td')
        if len(cols) < 6:
            continue
        
        serial = cols[0].text.strip()
        service_name = cols[1].text.strip()
        dept_name = cols[2].text.strip()
        category = cols[3].text.strip()
        timeline = cols[4].text.strip()
        
        apply_link = cols[5].find('a')
        href = apply_link.get('href', '') if apply_link else ''
        
        services[serial] = {
            'serial': serial,
            'service_name': service_name,
            'department': dept_name,
            'category': category,
            'timeline': timeline,
            'href': href
        }
    return services

def trace_redirects(session, start_url):
    """Trace external URL redirect hops and capture landing page details."""
    chain = [start_url]
    depth = 0
    pre_login_text = None
    status = "success"
    
    # Strip hashtag for redirect tracing if it causes issue
    url_to_fetch = start_url.split('#')[0] if '#' in start_url else start_url
    
    try:
        response = session.get(url_to_fetch, timeout=15, allow_redirects=True)
        # Add intermediate redirects to chain
        for r in response.history:
            chain.append(r.url)
        # Add final landing URL
        if response.url not in chain:
            chain.append(response.url)
            
        depth = len(response.history)
        
        # Parse final page content
        soup = BeautifulSoup(response.text, 'html.parser')
        text_content = soup.get_text()
        
        # Heuristic for login wall check
        is_login = any(w in text_content.lower() 
                       for w in ['login', 'sign in', 'sign-in', 'username', 'password', 'user id', 'passcode', 'लॉगिन', 'पासवर्ड'])
        
        if is_login:
            # Capture landing metadata + first 1000 characters of clean text
            title = soup.title.string.strip() if soup.title else 'Login Gate'
            body_text = re.sub(r'\s+', ' ', text_content).strip()[:1000]
            pre_login_text = f"Title: {title} | Content: {body_text}"
            
    except Exception as e:
        status = "incomplete_data"
        print(f"Error tracing redirects for {start_url}: {e}")
        
    return chain, depth, pre_login_text, status

def scrape_service_detail(session, service_id, lang='en'):
    """Fetch and parse service detail page in specified language."""
    url = f"{BASE_URL}instractionPageNew.do?serviceId={service_id}&lang={lang}"
    res = session.get(url, timeout=30)
    if res.status_code != 200:
        return None
        
    soup = BeautifulSoup(res.text, 'html.parser')
    return soup

def process_service(session, en_info, hi_info):
    """Processes a single service row, either tracing redirects or scraping details."""
    serial = en_info['serial']
    href = en_info['href']
    
    # Initialize basic record fields
    record = {
        "service_id": "",
        "service_name": en_info['service_name'],
        "service_name_hi": hi_info.get('service_name', ''),
        "department": en_info['department'],
        "department_code": "",
        "service_type": "direct_apply" if 'serviceId=' in href else "redirect",
        "eligibility": None,
        "documents": [],
        "documents_summary_en": "",
        "documents_summary_hi": "",
        "application_fee": None,
        "processing_time_days": None,
        "apply_url": "",
        "redirect_chain": [],
        "redirect_depth": 0,
        "how_to_apply": [],
        "grievance_officer": None,
        "scraped_at": datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        "status": "success"
    }
    
    # Assign department code and grievance officer
    dept_code, default_officer = get_dept_details(record['department'])
    record['department_code'] = dept_code
    record['grievance_officer'] = default_officer
    
    if record['service_type'] == "redirect":
        # Handle redirected services
        record['service_id'] = f"ext_{serial}"
        record['apply_url'] = href
        
        chain, depth, pre_login, status = trace_redirects(session, href)
        record['redirect_chain'] = chain
        record['redirect_depth'] = depth
        if pre_login:
            record['pre_login_text'] = pre_login
        record['status'] = status
        
    else:
        # Handle direct apply services
        parsed = urllib.parse.urlparse(href)
        q = urllib.parse.parse_qs(parsed.query)
        s_id = q.get('serviceId', [None])[0]
        record['service_id'] = s_id
        record['apply_url'] = f"{BASE_URL}newCitizenLogin.do" # standard apply link
        
        # Fetch English details
        soup_en = scrape_service_detail(session, s_id, 'en')
        if not soup_en:
            record['status'] = "incomplete_data"
            return record
            
        # Parse EN documents
        groups_en, status_en = parse_document_table(soup_en, is_hi=False)
        record['documents'] = groups_en
        if status_en == "incomplete_data":
            record['status'] = "incomplete_data"
            
        record['documents_summary_en'] = generate_summary_string(groups_en, is_hi=False)
        
        # Fetch Hindi details
        soup_hi = scrape_service_detail(session, s_id, 'hi')
        if soup_hi:
            groups_hi, _ = parse_document_table(soup_hi, is_hi=True)
            record['documents_summary_hi'] = generate_summary_string(groups_hi, is_hi=True)
            
        # Parse text content / instructions in English
        main_info_div = soup_en.find('div', class_='main-info-b')
        if main_info_div:
            # Extract paragraphs
            paragraphs = [p.text.strip() for p in main_info_div.find_all('p') if p.text.strip()]
            
            # Heuristic for Eligibility
            eligibility_str = None
            for p in paragraphs:
                if any(kw in p.lower() for kw in ['eligible', 'eligibility', 'who can', 'qualification']):
                    eligibility_str = p
                    break
            
            if eligibility_str:
                record['eligibility'] = eligibility_str
                record['how_to_apply'] = [p for p in paragraphs if p != eligibility_str]
            else:
                if paragraphs:
                    record['eligibility'] = paragraphs[0]
                    record['how_to_apply'] = paragraphs[1:]
                else:
                    record['eligibility'] = "Any resident of Chhattisgarh"
                    record['how_to_apply'] = ["Apply online via Sewa Setu portal or nearest Sewa Setu Kendra."]
        else:
            record['eligibility'] = "Any resident of Chhattisgarh"
            record['how_to_apply'] = ["Apply online via Sewa Setu portal or nearest Sewa Setu Kendra."]
            
        # Parse application fee
        fee_hdr = soup_en.find(string=lambda s: s and 'Fee Related Information' in s)
        fee_text = None
        if fee_hdr:
            parent_tag = fee_hdr.parent
            main_info = parent_tag.find_next(class_='main-info-b')
            if main_info:
                blocks = []
                for div_val in main_info.find_all('div'):
                    span_vals = [s.text.strip() for s in div_val.find_all('span') if s.text.strip()]
                    if len(span_vals) >= 2:
                        blocks.append(f"{span_vals[0]} {span_vals[1]}")
                if blocks:
                    fee_text = ", ".join(blocks)
                else:
                    # fallback to text content
                    fee_text = re.sub(r'\s+', ' ', main_info.text).strip()
                    if "Where to Apply?" in fee_text:
                        fee_text = fee_text.replace("Where to Apply?", "").strip()
        
        if not fee_text or fee_text.lower() in ['free', '₹0.0', '0', '0.0']:
            record['application_fee'] = "Free"
        else:
            record['application_fee'] = fee_text
            
        # Parse processing time
        time_hdr = soup_en.find(string=lambda s: s and 'Time Limit' in s)
        days = None
        if time_hdr:
            parent_tag = time_hdr.parent
            main_info = parent_tag.find_next(class_='main-info-b')
            if main_info:
                text = main_info.text.strip()
                match = re.search(r'(\d+)', text)
                if match:
                    days = int(match.group(1))
                    
        # Fallback to index table timeline if detail page has no time limit
        if not days and en_info.get('timeline'):
            match = re.search(r'(\d+)', en_info['timeline'])
            if match:
                days = int(match.group(1))
                
        record['processing_time_days'] = days

    return record

def main():
    parser = argparse.ArgumentParser(description='Structured Web Scraper for Seva Setu Portal')
    parser.add_argument('--limit', type=int, default=None, help='Limit number of services to scrape (for testing)')
    parser.add_argument('--output', type=str, default='services_data.json', help='Output JSON filepath')
    parser.add_argument('--threads', type=int, default=15, help='Number of threads for concurrent scraping')
    args = parser.parse_args()
    
    session = get_session()
    
    # Step 1: Fetch and align English and Hindi index pages
    en_index = scrape_index_page(session, 'en')
    hi_index = scrape_index_page(session, 'hi')
    
    if not en_index:
        print("Failed to fetch English index. Exiting.")
        sys.exit(1)
        
    print(f"Aligned {len(en_index)} services from index.")
    
    serials = list(en_index.keys())
    if args.limit:
        serials = serials[:args.limit]
        print(f"Limiting scrape to first {args.limit} services...")
        
    results = []
    
    # Step 2-6: Process each service concurrently
    print(f"Scraping details using {args.threads} threads...")
    
    with ThreadPoolExecutor(max_workers=args.threads) as executor:
        futures = {}
        for serial in serials:
            en_info = en_index[serial]
            hi_info = hi_index.get(serial, {})
            futures[executor.submit(process_service, session, en_info, hi_info)] = serial
            
        completed_count = 0
        for future in as_completed(futures):
            serial = futures[future]
            try:
                record = future.result()
                results.append(record)
                completed_count += 1
                if completed_count % 10 == 0 or completed_count == len(serials):
                    print(f"Progress: {completed_count}/{len(serials)} services processed.")
            except Exception as e:
                print(f"Error processing service serial {serial}: {e}")
                
    # Save results to file
    with open(args.output, 'w', encoding='utf-8') as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
        
    print(f"Scraping completed! Saved {len(results)} records to {args.output}")

if __name__ == '__main__':
    main()
