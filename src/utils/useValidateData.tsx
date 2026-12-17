interface validatedata{
    email:string|null;
    password:string|null;
    name?:string|null;
}

export const useValidateData = ({email,password,name}:validatedata)=> {

    console.log("useValidateData got called");


    if(!email || !password){
        return "enter valid credentials"
    }

    const validateName=/^[a-zA-Z]+([ a-zA-Z\'-]*[a-zA-Z]+)*$/.test(name);

    const validateEmail=/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);

    const validatePassword=/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(password);


    if(name?.trim().length>0 && !validateName && !validateEmail && !validatePassword){
        return "name email password are not valid";
    }
    else if(!validateEmail && !validatePassword){
        return "email and password are not valid";
    }
    else if((name?.trim().length>0 && !validateName) && !validatePassword){
        return "name and password are not valid";
    }
    else if((name?.trim().length>0 && !validateName) && !validateEmail){
        return "name and email are not valid";
    }
    else if(name?.trim().length>0 && !validateName){
        return "name is not valid";
    }
    else if(!validateEmail){
        return "email is not valid";
    }
    else if(!validatePassword){
        return "password is not valid";
    }

    return null;

}