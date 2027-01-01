import os
import shutil

qin_root = "../dist"
os.system("mvn clean install")
os.makedirs(f"{qin_root}/prod", exist_ok=True)
shutil.copytree("./dist", f"{qin_root}/prod", dirs_exist_ok=True)
shutil.copy("./setup-prod.json", f"{qin_root}/prod/setup.json")
shutil.copy("./qinpel.bat", f"{qin_root}/prod/qinpel.bat")
shutil.copy("./qinpel.sh", f"{qin_root}/prod/qinpel.sh")
