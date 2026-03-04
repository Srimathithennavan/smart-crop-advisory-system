from playwright.sync_api import sync_playwright

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        
        # Capture console messages
        page.on("console", lambda msg: print(f"Browser Console: {msg.text}"))
        page.on("pageerror", lambda err: print(f"Browser Error: {err}"))
        
        # Navigate to dashboard
        try:
            print("Navigating to dashboard...")
            page.goto("http://127.0.0.1:5000/dashboard.html")
            
            # Wait for any potential errors to fire on DOMContentLoaded
            page.wait_for_timeout(2000)
            print("Done checking.")
        except Exception as e:
            print(f"Error navigating: {e}")
        finally:
            browser.close()

if __name__ == "__main__":
    run()
